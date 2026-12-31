import type { Lesson } from "./lessons";
import { redirected, sectionOf, zombiesAfterOneWait, type CObject } from "@/game/sim/program";

/**
 * Kernel Summit lessons on the process image: address space, linking and
 * loading, file descriptors and signal handlers. Original wording, Linux on
 * x86-64 with GCC or Clang and glibc defaults. Computed quick checks come from
 * `game/sim/program.ts`; all are tested in tests/programLessons.test.ts.
 */
const MMOVE = { name: "Recall", type: "memory", power: 30 } as const;
const PMOVE = { name: "Recall", type: "process", power: 30 } as const;

/** The address-space quick check's objects, in option order. */
export const IMAGE_CHECK_OBJECTS: { code: string; object: CObject }[] = [
  { code: "int limit = 5; at file scope", object: { kind: "static", init: true } },
  { code: "char log_buf[1 << 20]; at file scope", object: { kind: "static", init: false } },
  { code: "the machine code of main", object: { kind: "function" } },
  { code: "the block returned by malloc(64)", object: { kind: "malloc" } },
  { code: "the string literal in puts(\"ready\")", object: { kind: "constant" } },
];
const IN_FILE = ["text", "rodata", "data"];

/** `prog 2>&1 > out.log` */
export const REDIRECT_CHECK = redirected([{ fd: 2, dupOf: 1 }, { fd: 1, file: "out.log" }]);
const REDIRECT_OPTIONS = [
  { label: "stdout to out.log, stderr to the terminal", out: "out.log", err: "terminal" },
  { label: "Both to out.log", out: "out.log", err: "out.log" },
  { label: "stderr to out.log, stdout to the terminal", out: "terminal", err: "out.log" },
  { label: "Both to the terminal", out: "terminal", err: "terminal" },
];

export const ZOMBIE_CHECK = zombiesAfterOneWait(4);

export const PROGRAM_LESSONS: Lesson[] = [
  {
    id: "image-layout",
    gym: "interview",
    title: "The process address space",
    pages: [
      {
        heading: "One map per process",
        body: [
          "A process sees its own virtual address space. From low to high addresses on Linux you find the code (`text`), read-only data, initialised globals (`data`), zeroed globals (`bss`), the heap, a wide area for mappings (shared libraries, thread stacks, large allocations) and, near the top of user space, the main stack. `/proc/<pid>/maps` prints the real thing.",
          "The heap grows up and the stack grows down. `malloc` takes small blocks from the heap, which `brk` extends; glibc serves large ones (128 KiB and up at first) with their own `mmap`. Address space layout randomisation moves the stack, heap and libraries on every run.",
        ],
        diagram: "addrspace",
      },
      {
        heading: "In the file or only in memory",
        body: [
          "The executable stores code, constants and initialised data, because their bytes have to come from somewhere. For `bss` it records only a size, and the loader maps zero pages. Heap and stack are not in the file at all: they exist only while the program runs.",
          "Having an address is not the same as using memory. Pages get a physical frame on first touch, so a process can have a huge virtual size (VSZ) and a small resident size (RSS). Interviewers like to ask which of the two a growing number is.",
        ],
      },
    ],
    check: {
      id: "lesson-image-layout",
      kind: "multi",
      prompt: "Which of these take up space in the executable file? Select all that apply.",
      options: IMAGE_CHECK_OBJECTS.map((o) => o.code),
      answers: IMAGE_CHECK_OBJECTS.flatMap((o, i) => (IN_FILE.includes(sectionOf(o.object)) ? [i] : [])),
      explain: "limit is in data, main in text and the literal in rodata: all stored in the file. log_buf is in bss, which records only its size, and the malloc block exists only at run time.",
      move: MMOVE,
    },
  },
  {
    id: "image-linking",
    gym: "interview",
    title: "Linking and loading",
    pages: [
      {
        heading: "From source to executable",
        body: [
          "The compiler turns each source file into an object file: machine code, a symbol table and relocations (the places that still need an address). The linker joins them, matches every used symbol with a definition and fills in addresses. `undefined reference to 'f'` is the linker speaking, not the compiler.",
          "With static linking the needed library code is copied into your program. With dynamic linking the program only records which shared libraries it needs, so fifty processes can share one copy of libc in memory and a library fix needs no rebuild.",
        ],
        diagram: "linking",
      },
      {
        heading: "What execve really starts",
        body: [
          "`execve` replaces the address space. The kernel maps the program's segments and, for a dynamic binary, its interpreter (`ld.so`), builds the new stack with `argv`, `envp` and the auxiliary vector, and starts in `ld.so`. Nothing is read in full: pages fault in as they are touched.",
          "`ld.so` maps the needed libraries, applies relocations and jumps to the program's `_start`, which leads to `main`. Calls into libraries go through the PLT and read their target from the GOT, filled in on first call or, with `-z now`, all at load time. Position-independent executables let the code itself be loaded anywhere.",
        ],
      },
    ],
    check: {
      id: "lesson-image-linking",
      kind: "order",
      prompt: "A dynamically linked program is started. Put these steps in order.",
      steps: [
        "execve enters the kernel",
        "The kernel maps the program and ld.so, and builds the stack",
        "ld.so maps the shared libraries",
        "ld.so fills in addresses (relocations)",
        "_start runs and calls into main",
      ],
      explain: "The kernel maps only the program and its interpreter. Libraries are the job of ld.so, in user space, and they must be mapped before addresses inside them can be filled in. Only then does the program's own entry point run.",
      move: PMOVE,
    },
  },
  {
    id: "image-fds",
    gym: "interview",
    title: "File descriptors",
    pages: [
      {
        heading: "Three tables",
        body: [
          "A file descriptor is a small number that indexes the process's descriptor table. Each entry points to an open file description, shared system-wide bookkeeping that holds the offset and flags such as `O_APPEND` and `O_NONBLOCK`. That in turn refers to the file itself (the inode), socket or pipe.",
          "`open` makes a new description with its own offset and returns the lowest free number. `dup`, `dup2` and `fork` copy only the pointer, so the copies share one offset. The close-on-exec flag is the exception that lives on the descriptor itself: set it with `O_CLOEXEC` so children that `exec` do not inherit it.",
        ],
        diagram: "fdtables",
      },
      {
        heading: "What goes wrong",
        body: [
          "The shell applies redirections left to right. `> out.log 2>&1` points 1 at the file, then copies 1 to 2. Reverse the order and 2 is a copy of what 1 was before the file was opened.",
          "Three classic production bugs: leaking descriptors until `open` or `accept` fails with `EMFILE` (check `/proc/<pid>/fd` and `ulimit -n`); a pipe reader that never sees end of file because someone still holds a write end; and a deleted log that still fills the disk because a process keeps it open (`lsof +L1`).",
        ],
      },
    ],
    check: {
      id: "lesson-image-redirect",
      prompt: "You run prog 2>&1 > out.log in a terminal. Where do stdout and stderr go?",
      options: REDIRECT_OPTIONS.map((o) => o.label),
      answer: REDIRECT_OPTIONS.findIndex((o) => o.out === REDIRECT_CHECK[1] && o.err === REDIRECT_CHECK[2]),
      explain: "2>&1 comes first, when 1 still points at the terminal, so 2 gets the terminal. Then > out.log moves only 1. To capture both, write > out.log 2>&1.",
      move: PMOVE,
    },
  },
  {
    id: "image-signals",
    gym: "interview",
    title: "Signals and handlers",
    pages: [
      {
        heading: "Delivery",
        body: [
          "A signal is a small asynchronous notice. Each one has a disposition: the default (often kill, sometimes core dump, stop or ignore), ignore, or your handler, installed with `sigaction`. `SIGKILL` and `SIGSTOP` cannot be caught, blocked or ignored.",
          "A pending signal is delivered when a thread is about to return to user space. The kernel builds a frame on that thread's stack, runs the handler and resumes through `sigreturn`. A blocked slow call may return `EINTR` unless `SA_RESTART` is set, and some, such as `epoll_wait`, are never restarted.",
        ],
        diagram: "sigdeliver",
      },
      {
        heading: "Writing a safe handler",
        body: [
          "A handler can interrupt `malloc` or `printf` while they hold a lock, so calling them again can deadlock or corrupt memory. Use only async-signal-safe functions such as `write`, save and restore `errno`, and ideally just set a `volatile sig_atomic_t` flag, write to a self-pipe, or block the signal and read it with `signalfd`.",
          "Standard signals are not counted: several sent while one is pending become one. Threads share dispositions but each has its own mask. After `execve`, caught signals go back to the default and ignored ones stay ignored.",
        ],
      },
    ],
    check: {
      id: "lesson-image-zombies",
      kind: "numeric",
      prompt: "A SIGCHLD handler calls waitpid exactly once. Four children exit while SIGCHLD is blocked, then it is unblocked. No other SIGCHLD arrives. How many zombies remain?",
      answer: ZOMBIE_CHECK,
      unit: "zombies",
      explain: "The four exits leave one pending SIGCHLD, so the handler runs once and reaps one child: 3 remain. Loop on waitpid(-1, &status, WNOHANG) until it returns 0 or -1.",
      move: PMOVE,
    },
  },
];
