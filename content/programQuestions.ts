import { deliveries, fileBytes, maxFrames, offsetsAfter, sectionOf } from "@/game/sim/program";
import type { Question } from "@/game/engine/question";
import type { MoveType } from "@/game/engine/types";

/**
 * The process-image round: address space layout, linking and loading, file
 * descriptors, signal delivery, and three costs interviewers like (vDSO calls,
 * thundering herds, TLB shootdowns). Computed answers come from
 * `game/sim/program.ts`. Linux on x86-64.
 */
const mv = (name: string, type: MoveType, power: number) => ({ name, type, power });

const MiB = 1 << 20;
const SECTION_OPTIONS = ["In .data", "In .bss", "On the heap", "On the stack"] as const;
const shared = offsetsAfter([{ op: "open", fd: "parent" }, { op: "dup", from: "parent", fd: "child" }, { op: "read", fd: "child", bytes: 100 }]);
const mixed = offsetsAfter([{ op: "open", fd: "a" }, { op: "dup", from: "a", fd: "b" }, { op: "open", fd: "c" }, { op: "read", fd: "a", bytes: 10 }]);

export const PROGRAM_QUESTIONS: Question[] = [
  {
    id: "pg-bss",
    prompt: "A C file declares `static int hits[1000];` at file scope, with no initialiser. Where does the array live in the running process?",
    options: SECTION_OPTIONS,
    answer: SECTION_OPTIONS.indexOf(`In .${sectionOf({ kind: "static", init: false }) as "bss"}`),
    explain: "Objects with static storage and no non-zero initialiser go in .bss. The executable records only how big it is, and the loader provides zero-filled pages, which become real memory when first written.",
    move: mv("Zero Page", "memory", 30),
  },
  {
    id: "pg-exe-size",
    kind: "numeric",
    prompt: "A program gains two globals: `char a[4 << 20];` and `char b[4 << 20] = {1};`. By about how many MiB does the executable file grow?",
    answer: (fileBytes(4 * MiB, false) + fileBytes(4 * MiB, true)) / MiB,
    unit: "MiB",
    explain: "`b` has a non-zero byte, so all 4 MiB of it are stored in .data. `a` is all zeroes and goes in .bss, which takes no space in the file beyond its recorded size. Both still use 8 MiB of address space.",
    move: mv("Heavy Image", "memory", 34),
  },
  {
    id: "pg-recursion",
    kind: "numeric",
    prompt: "The stack limit is 8 MiB and each call of a recursive function uses a 4 KiB frame. Ignoring what is already on the stack, about how many nested calls fit before it overflows?",
    answer: maxFrames(8 * MiB, 4096),
    explain: "8 MiB / 4 KiB = 2048. 8 MiB is a common default for `ulimit -s`. Going past it touches memory the kernel will not add to the stack, and the process gets SIGSEGV.",
    move: mv("Deep Dive", "memory", 32),
  },
  {
    id: "pg-guard",
    prompt: "A thread created with default attributes recurses too deeply. What normally stops it from silently overwriting the next thread's stack?",
    options: ["The compiler checks the stack depth on every call", "The kernel grows the thread's stack into free memory", "An inaccessible guard region at the end of the stack, so the access faults", "Each thread has its own page table"],
    answer: 2,
    explain: "A pthread stack is a fixed-size mapping with a guard region that has no access rights; touching it raises SIGSEGV. A single frame larger than the guard could jump over it, which is what `-fstack-clash-protection` is for. Threads of one process share one page table.",
    move: mv("Guard Rail", "memory", 34),
  },
  {
    id: "pg-shared-lib",
    prompt: "Fifty processes use the same shared library. What do they typically share in physical memory?",
    options: ["Nothing: each process gets a full private copy", "The library's code and read-only pages; writable data becomes private on the first write", "Everything, including the library's global variables", "Only the symbol names, while the code is copied"],
    answer: 1,
    explain: "The loader maps the file privately in each process. Unmodified pages come from the one copy in the page cache, and a write (to a global, or by the dynamic linker applying relocations) gives that process its own copy of the page. Position-independent code is what keeps the text unmodified.",
    move: mv("One Copy", "memory", 32),
  },
  {
    id: "pg-lazy-bind",
    prompt: "With lazy binding, what happens on a program's first call to a function in a shared library?",
    options: ["The kernel loads the whole library from disk at that moment", "The compiler's fixed address is used directly", "A system call is made for this and every later call", "The call goes through the PLT to the dynamic linker, which finds the address and stores it in the GOT"],
    answer: 3,
    explain: "Later calls jump straight to the stored address through the GOT. It all happens in user space. Binaries built with full RELRO (`-z now`), common on current distributions, resolve every symbol at load time instead and then make the GOT read-only.",
    move: mv("Late Bind", "process", 36),
  },
  {
    id: "pg-fork-offset",
    kind: "numeric",
    prompt: "A process opens a file and calls fork(). The child reads 100 bytes and exits; the parent waits for it, then reads. At which byte offset does the parent's read start?",
    answer: shared.parent,
    explain: "fork() copies the descriptor table, but both entries point at the same open file description, which holds the offset. The child's read moved it to 100 for both.",
    move: mv("Shared Cursor", "process", 34),
  },
  {
    id: "pg-dup-open",
    prompt: "`a = open(f); b = dup(a); c = open(f);` then 10 bytes are read through `a`. Where do the next reads through `b` and `c` start?",
    options: [`b at ${mixed.b}, c at ${mixed.c}`, "b at 0, c at 0", "b at 10, c at 10", "b at 0, c at 10"],
    answer: 0,
    explain: "dup() gives a second descriptor for the same open file description, so the offset is shared. A second open() of the same file creates a new description with its own offset.",
    move: mv("Split Handle", "process", 34),
  },
  {
    id: "pg-sigchld",
    kind: "numeric",
    prompt: "A parent has SIGCHLD blocked while three of its children exit. It then unblocks the signal. How many times does its SIGCHLD handler run?",
    answer: deliveries(3, false),
    explain: "A standard signal is either pending or not; it is not counted. That is why a SIGCHLD handler calls `waitpid(-1, &st, WNOHANG)` in a loop until no exited child is left.",
    move: mv("Lost Knock", "process", 36),
  },
  {
    id: "pg-sigrt",
    kind: "numeric",
    prompt: "SIGRTMIN is blocked, sent to the process three times with sigqueue(), then unblocked. With a handler installed and room in the signal queue, how many times does the handler run?",
    answer: deliveries(3, true),
    explain: "Real-time signals are queued, one entry per send, up to a limit (`RLIMIT_SIGPENDING`), and each can carry a value. Standard signals sent while already pending are merged.",
    move: mv("Queued Knock", "process", 34),
  },
  {
    id: "pg-vdso",
    prompt: "A service calls clock_gettime(CLOCK_MONOTONIC) a million times a second, yet strace shows none of those calls. Why?",
    options: ["strace drops calls that are too frequent", "The vDSO answers them in user space, from data the kernel maps into the process", "libc asks the time only once and counts loop iterations", "The calls are batched and made once a second"],
    answer: 1,
    explain: "The vDSO is a small library the kernel maps into each process. It reads the clock data and the CPU counter without entering the kernel. With some clock sources it cannot, and falls back to a real system call, which then does show up and costs far more.",
    move: mv("No Trap", "process", 32),
  },
  {
    id: "pg-herd",
    prompt: "Eight worker threads each have their own epoll instance watching one shared listening socket. One connection arrives and all eight wake up; seven find nothing to accept. What is the usual fix?",
    options: ["Make the socket blocking and keep epoll", "Raise the listen backlog", "Register with EPOLLEXCLUSIVE, or give each worker its own SO_REUSEPORT socket", "Use level-triggered instead of edge-triggered events"],
    answer: 2,
    explain: "This is a thundering herd. EPOLLEXCLUSIVE (Linux 4.5) limits the wake-up to one or a few of the waiting instances. SO_REUSEPORT gives each worker a separate accept queue and the kernel spreads connections over them.",
    move: mv("Stampede", "sync", 36),
  },
  {
    id: "pg-shootdown",
    prompt: "A program with threads busy on 64 x86-64 CPUs maps and unmaps memory constantly, and munmap() is far slower than in a single-threaded test. What is the main extra cost?",
    options: ["Each thread keeps a private page table that must be copied", "The disk has to be synced on every unmap", "The scheduler moves every thread to one CPU first", "Inter-processor interrupts that make the other CPUs drop their stale TLB entries"],
    answer: 3,
    explain: "This is a TLB shootdown. The other CPUs running this address space may have cached the removed translations, and x86 has traditionally needed an interrupt to make each one flush. Reusing buffers instead of unmapping them avoids it. (Newer CPUs with broadcast invalidation reduce the cost.)",
    move: mv("Shootdown", "memory", 40),
  },
];
