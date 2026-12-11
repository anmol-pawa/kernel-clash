import type { Chain } from "@/game/engine/chains";
import type { McqQ } from "@/game/engine/question";
import type { MoveType } from "@/game/engine/types";

/**
 * Follow-up chains (batch 1 of 2: mutex, page fault, thread vs process,
 * deadlock). Each chain has three links of rising depth; the second and third
 * links carry a gentler `soft` form asked after a miss. Linux/glibc claims are
 * for current mainline kernels and glibc's default mutex type, as of December 2026.
 */
const mv = (name: string, type: MoveType, power: number) => ({ name, type, power });
const mcq = (id: string, prompt: string, options: string[], answer: number, explain: string, move = mv("Probe", "process", 30)): McqQ => ({ id, prompt, options, answer, explain, move });

export const INTERVIEW_CHAINS: Chain[] = [
  {
    id: "ch-mutex",
    title: "The mutex",
    opener: "Let's start simple: tell me about a mutex.",
    links: [
      {
        q: mcq("ch-mutex-1", "What does a mutex guarantee?", ["At most one thread holds it at a time, so the code it guards runs one thread at a time", "That threads run in the order they asked for the lock", "That the guarded data is copied for each thread", "That the holder is never preempted by the scheduler"], 0, "Mutual exclusion is the whole contract: while one thread holds the lock, others wait. It promises nothing about fairness or order, and the holder can still be descheduled; the others just keep waiting.", mv("Lock Down", "sync", 32)),
        hint: "Think about what the name stands for: mutual ...",
      },
      {
        q: mcq("ch-mutex-2", "Ten threads call pthread_mutex_lock on a default glibc mutex that is held. What do the waiters do on Linux?", ["They spin on the CPU until the holder unlocks", "They sleep in the kernel (futex wait) and are woken on unlock", "Each gets a SIGSEGV", "They are killed after a timeout"], 1, "A default (non-adaptive) mutex does not spin forever: after finding the lock taken, a waiter sleeps in futex(FUTEX_WAIT) so it burns no CPU, and unlock wakes one waiter. Spinning is what a spinlock does.", mv("Queue Up", "sync", 34)),
        soft: mcq("ch-mutex-2s", "A thread calls lock on a mutex that another thread holds. What happens to the caller?", ["It waits (blocks) until the holder unlocks", "It takes the lock anyway", "The call fails and the thread exits", "The holder is forced to unlock"], 0, "Lock is a blocking call: the caller waits its turn. On Linux the wait is a sleep in the kernel, so it costs no CPU.", mv("Queue Up", "sync", 30)),
        hint: "A waiter should not waste the CPU that the holder needs to finish. Where can a thread wait without running?",
      },
      {
        q: mcq("ch-mutex-3", "How can a futex-based mutex avoid any system call when nobody else wants the lock?", ["It disables interrupts instead", "Lock is an atomic compare-and-swap on a word in user memory; only a failed attempt calls futex wait, and unlock calls futex wake only if waiters exist", "It always spins in user space and never sleeps", "The kernel pre-grants the lock to each thread at creation"], 1, "The lock state lives in a user-space word. The uncontended path is one atomic instruction each way, with no kernel entry. Only contention needs the kernel, to sleep or to wake, which is the whole point of a futex.", mv("Fast Path", "sync", 40)),
        soft: mcq("ch-mutex-3s", "Why can locking an uncontended mutex be quick even though the kernel is not involved?", ["A single atomic instruction on user-space memory is enough when no one else holds it", "The CPU ignores the lock when only one thread runs", "The compiler removes all locks", "Mutexes are only checked at program exit"], 0, "With no competition, an atomic compare-and-swap on the lock word succeeds at once. The kernel is only called when there is someone to put to sleep or wake.", mv("Fast Path", "sync", 34)),
        hint: "Entering the kernel is expensive. What is the cheapest operation that can safely claim a word that nobody else is touching?",
      },
    ],
  },
  {
    id: "ch-pagefault",
    title: "The page fault",
    opener: "A process just page-faulted. Walk me through it.",
    links: [
      {
        q: mcq("ch-pagefault-1", "What is a page fault?", ["An exception raised when an access has no valid (or permitted) translation, which the kernel then handles", "A hardware failure in a RAM chip", "A bug in the program that always ends it", "A full disk"], 0, "The MMU raises an exception when the page-table entry is missing, not present or forbids the access. The kernel decides: map the page, copy it, grow the stack, or send SIGSEGV. Most faults are normal and invisible to the program.", mv("Fault Handler", "memory", 34)),
        hint: "Most page faults are routine, not errors. Who gets control when the translation fails?",
      },
      {
        q: mcq("ch-pagefault-2", "What separates a minor page fault from a major one?", ["Minor faults are in kernel code, major in user code", "A minor fault is fixed without disk I/O (page already in memory or a zero page); a major fault must read from storage", "A major fault kills the process", "Minor faults happen only once per process"], 1, "Both are legal faults. A minor one only has to wire a page that is already in RAM (page cache, a zero page, a shared page) into the page table. A major one waits for I/O, which is thousands of times slower.", mv("Page In", "memory", 36)),
        soft: mcq("ch-pagefault-2s", "One page fault is resolved from RAM and another needs a disk read. Which is slower?", ["The disk read: storage is far slower than memory", "The RAM one", "They cost the same", "Neither: faults are free"], 0, "A fault that waits for storage (a major fault) takes orders of magnitude longer than one that only edits a page table.", mv("Page In", "memory", 32)),
        hint: "Ask whether the data the process wants is already somewhere in RAM.",
      },
      {
        q: mcq("ch-pagefault-3", "After fork(), the parent and child both write to the same data page. What happens?", ["The write faults on a read-only shared page; the kernel copies the page, maps the copy writable for the writer and resumes it", "Both processes crash", "The write silently changes the other process's data", "fork() had already copied all memory, so nothing happens"], 0, "fork() shares pages copy-on-write: both page tables point at the same frames, marked read-only. The first write faults, the kernel gives the writer a private copy, and both carry on. Reads never fault.", mv("Copy Fault", "memory", 40)),
        soft: mcq("ch-pagefault-3s", "Why doesn't fork() copy a process's whole memory right away?", ["It shares pages copy-on-write and copies only the ones that get written", "Memory cannot be copied", "The child never uses memory", "The kernel is too slow to copy"], 0, "Copying everything would be slow and wasteful, especially when the child calls exec straight away. Sharing read-only and copying on the first write defers the cost to the pages that really change.", mv("Copy Fault", "memory", 34)),
        hint: "If both processes share the frames read-only, what must happen the first time one of them writes?",
      },
    ],
  },
  {
    id: "ch-thread",
    title: "Thread versus process",
    opener: "What is the difference between a thread and a process?",
    links: [
      {
        q: mcq("ch-thread-1", "What is the main difference between threads and processes?", ["Threads of one process share its address space and open files, each with its own stack and registers; processes have separate address spaces", "Threads cannot run in parallel", "Processes cannot use more than one CPU", "Threads have separate memory but share the CPU"], 0, "Threads are execution contexts inside one process: shared heap, code, globals and file descriptors, private stacks and registers. Separate processes are isolated from each other unless they set up shared memory.", mv("Split", "process", 32)),
        hint: "Which one of the two can overwrite the other's heap with a stray pointer?",
      },
      {
        q: mcq("ch-thread-2", "On Linux, how does the kernel treat a thread internally?", ["As a task created by clone() with sharing flags (such as CLONE_VM), scheduled like any other task", "As a user-space object the kernel never sees", "As a special process that cannot be scheduled alone", "As a signal handler"], 0, "Linux has one kind of schedulable entity, the task. fork() and pthread_create() both end in clone(), differing in what is shared (address space, files, signal handlers). Each thread has its own TID and is scheduled separately.", mv("Clone Call", "process", 36)),
        soft: mcq("ch-thread-2s", "Does the Linux scheduler pick whole processes or individual threads to run?", ["Individual threads (tasks)", "Only whole processes", "Only the first thread of each process", "Only kernel threads"], 0, "The kernel schedules tasks, and each thread of a process is its own task, so the threads of one process can run on different CPUs at the same time.", mv("Clone Call", "process", 30)),
        hint: "Think about what pthread_create must ask the kernel for, and how that differs from fork.",
      },
      {
        q: mcq("ch-thread-3", "Why is switching between two threads of the same process usually cheaper than switching between two processes?", ["Same address space: no page-table switch, so cached translations in the TLB stay useful", "Threads have no registers to save", "Threads skip the scheduler", "Processes must be written to disk first"], 0, "A thread switch still saves and restores registers, but the address space stays the same, so the page-table base need not change and the TLB and caches stay warm. Features like PCID soften the cost of a process switch, but do not erase the gap.", mv("Switch Cost", "scheduler", 40)),
        soft: mcq("ch-thread-3s", "When the CPU switches between two threads of the same process, what stays the same?", ["The address space (page tables)", "The stack", "The registers", "The program counter"], 0, "Each thread has its own stack, registers and program counter, so those change. The memory map is shared, so it does not.", mv("Switch Cost", "scheduler", 34)),
        hint: "Compare what has to change when the next thread runs in the same memory map versus a different one.",
      },
    ],
  },
  {
    id: "ch-deadlock",
    title: "Deadlock",
    opener: "How would you explain a deadlock to a new teammate?",
    links: [
      {
        q: mcq("ch-deadlock-1", "Which set lists the four conditions that must all hold for a deadlock?", ["Mutual exclusion, hold and wait, no preemption, circular wait", "Starvation, priority inversion, livelock, aging", "Paging, swapping, thrashing, fragmentation", "Race, overflow, leak, underflow"], 0, "The Coffman conditions: resources are exclusive, a process holds some while waiting for more, resources cannot be taken away, and the waits form a cycle. Break any one and deadlock cannot occur.", mv("Four Chains", "sync", 34)),
        hint: "They describe resources that can't be shared or taken back, and processes waiting on each other in a loop.",
      },
      {
        q: mcq("ch-deadlock-2", "Which practice breaks the circular-wait condition for lock-based code?", ["Always acquire locks in one global order", "Add more CPUs", "Use bigger stacks", "Release locks in a random order"], 0, "If every thread takes locks in the same fixed order, no cycle of 'holds one, wants the next' can form. Release order does not matter for this; CPUs and stack size are unrelated.", mv("Order Decree", "sync", 36)),
        soft: mcq("ch-deadlock-2s", "Two threads each need locks A and B. Which acquisition pattern can never deadlock between them?", ["Both lock A first, then B", "One locks A then B, the other B then A", "Each locks only the lock it needs second", "Both lock B first but only try, never release"], 0, "With the same order, whoever gets A first can always go on to get B, because the other thread is stuck waiting for A and holds nothing the first needs.", mv("Order Decree", "sync", 30)),
        hint: "A cycle needs one thread holding what the other wants while wanting what the other holds. How do you rule that out?",
      },
      {
        q: mcq("ch-deadlock-3", "transfer(from, to) must lock both accounts, and callers pass them in either order. What is a sound way to avoid deadlock?", ["Lock them in a fixed order derived from the data, such as lowest account id first", "Lock 'from' then 'to', as written", "Lock one account, then sleep a random time before the other", "Skip locking and hope transfers don't overlap"], 0, "The call-site order varies, so impose one from a stable key (an id or, for objects, an address). Then every thread orders the same pair identically. Lock-then-sleep only makes a deadlock rarer, not impossible, and no locking is a data race.", mv("Stable Order", "sync", 40)),
        soft: mcq("ch-deadlock-3s", "Transfers between accounts 7 and 3 are requested in both directions at once. In what order should each transfer take the two locks?", ["Lowest id first: 3 then 7 for both", "The 'from' account first", "3 then 7 for one direction and 7 then 3 for the other", "Whichever arrives first"], 0, "Pick one rule that does not depend on direction: lowest id first. Then a 3→7 and a 7→3 transfer both start with account 3, so neither can hold what the other waits for.", mv("Stable Order", "sync", 34)),
        hint: "The order must not depend on which account is the sender. What could both threads compute identically?",
      },
    ],
  },
];
