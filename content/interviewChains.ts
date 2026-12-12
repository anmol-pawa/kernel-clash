import type { Chain } from "@/game/engine/chains";
import type { McqQ } from "@/game/engine/question";
import type { MoveType } from "@/game/engine/types";

/**
 * Follow-up chains (batch 1: mutex, page fault, thread vs process, deadlock;
 * batch 2: fork/exec, virtual memory and TLB, the scheduler, epoll/io_uring). Each chain has three links of rising depth; the second and third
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
  {
    id: "ch-forkexec",
    title: "fork and exec",
    opener: "How does a shell run a command like ls?",
    links: [
      {
        q: mcq("ch-forkexec-1", "What does fork() return, and to whom?", ["The child's PID to the parent and 0 to the child", "0 to the parent and the child's PID to the child", "The parent's PID to both", "Nothing: it never returns"], 0, "fork() returns twice: in the parent it gives the new child's PID, in the child it gives 0. A negative value means it failed. That is how one code path tells the two apart.", mv("Fork Road", "process", 32)),
        hint: "The parent needs a way to name the child later (to wait for it). The child can just say 'I am the new one'.",
      },
      {
        q: mcq("ch-forkexec-2", "What does a successful execve() do to the calling process?", ["Creates a second process running the new program", "Replaces its program image with a new one, keeping the PID and most open file descriptors", "Returns to the caller once the new program ends", "Copies the file into the process's heap"], 1, "exec does not create a process: the same process (same PID) gets a fresh address space holding the new program. Open file descriptors survive unless marked close-on-exec. On success the old code never runs again, so exec only returns on error.", mv("Image Swap", "process", 36)),
        soft: mcq("ch-forkexec-2s", "A shell wants to run ls. Which two calls does it typically combine?", ["exec twice in a row", "wait() then fork()", "fork() to make a child, then exec in the child to load ls", "pipe() then kill()"], 2, "fork creates the child process, and exec turns the child into ls while the shell keeps running and waits for it.", mv("Image Swap", "process", 30)),
        hint: "One call makes a new process, the other changes which program a process runs.",
      },
      {
        q: mcq("ch-forkexec-3", "In 'ls > out.txt', where does the shell redirect stdout?", ["In the parent before forking, permanently", "Inside ls, which parses the > itself", "In the kernel, which recognises the character >", "In the child, between fork and exec: open the file and dup2 it onto fd 1"], 3, "The shell, not ls, handles redirection. In the child it opens out.txt, dup2s it onto descriptor 1, and then execs. The descriptor table survives exec, so ls writes to fd 1 without knowing it is a file. Doing it in the parent would redirect the shell itself.", mv("Redirect", "process", 40)),
        soft: mcq("ch-forkexec-3s", "Why can ls write to a file when started as 'ls > out.txt', although ls knows nothing about the file?", ["Its file descriptor 1 already points at the file when it starts", "ls reads the shell's mind", "The kernel renames ls's output", "ls opens every file in the directory"], 0, "Descriptors are inherited across fork and exec. The shell arranges for fd 1 to refer to the file, and ls just writes to fd 1 as usual.", mv("Redirect", "process", 34)),
        hint: "The descriptor table is kept across exec. So where is the best moment to change what fd 1 points at?",
      },
    ],
  },
  {
    id: "ch-vm",
    title: "Virtual memory and the TLB",
    opener: "Tell me how a virtual address becomes a physical one.",
    links: [
      {
        q: mcq("ch-vm-1", "What does the MMU do on every memory access?", ["Copies the page to disk", "Translates the virtual address to a physical one using the page tables, checking permissions", "Chooses which process runs next", "Encrypts the address"], 1, "The memory management unit walks (or looks up a cached copy of) the page-table entry, produces the physical address and checks that the access (read, write, execute, user or kernel) is allowed. If not, it raises a page fault.", mv("Translate", "memory", 32)),
        hint: "It sits between the CPU and RAM. What must it do to every address the program uses?",
      },
      {
        q: mcq("ch-vm-2", "What is the TLB?", ["A table of all processes", "A file-system journal", "A small cache of recent virtual-to-physical translations inside the CPU", "A swap partition"], 2, "Walking multi-level page tables takes several memory reads per access, so the CPU keeps recent translations in a translation lookaside buffer. A hit makes translation almost free; a miss costs a page-table walk.", mv("Cache Hit", "memory", 34)),
        soft: mcq("ch-vm-2s", "Page tables live in RAM. Why would the CPU keep a small cache of translations?", ["RAM cannot be read twice", "To store the program's code", "To save disk space", "Otherwise each memory access would need extra memory reads just to translate the address"], 3, "Without a cache, translating one address means reading several page-table levels first. A tiny fast cache of recent translations removes that overhead in the common case.", mv("Cache Hit", "memory", 30)),
        hint: "Think about how many extra memory reads a four-level table walk adds if nothing is cached.",
      },
      {
        q: mcq("ch-vm-3", "A context switch changes the page-table root to another process's. What must the kernel do about stale TLB entries?", ["Flush them, or tag entries with an address-space ID (PCID on x86) so they are not confused between processes", "Nothing: the TLB is always correct", "Copy the TLB to disk", "Disable paging until the switch ends"], 0, "Cached translations belong to the old address space. Either flush the TLB (costly: the next process starts cold) or tag entries with an address-space ID so both sets can coexist. Without one of these, a process could use another's mappings.", mv("Flush", "memory", 40)),
        soft: mcq("ch-vm-3s", "Two processes both map virtual address 0x1000 to different frames. Why would a TLB that ignores which process owns an entry be dangerous?", ["It would use too much RAM", "A stale entry could send one process to the other's memory", "It would slow the disk", "Nothing: addresses never overlap"], 1, "Virtual addresses are per process. An entry cached for one process must not be used by the next, so it has to be flushed or tagged with the owning address space.", mv("Flush", "memory", 34)),
        hint: "The same virtual number means different things in different processes. How can the cache tell them apart?",
      },
    ],
  },
  {
    id: "ch-sched",
    title: "The scheduler",
    opener: "How does a general-purpose OS decide which thread runs next?",
    links: [
      {
        q: mcq("ch-sched-1", "What problem does a CPU scheduler solve?", ["Choosing which file to open", "Allocating disk blocks", "Choosing which runnable task gets a CPU and for how long", "Resolving network addresses"], 2, "With more runnable tasks than CPUs, the scheduler picks who runs now and when to switch, balancing throughput, latency and fairness.", mv("Pick One", "scheduler", 32)),
        hint: "There are more runnable tasks than CPUs. Who decides?",
      },
      {
        q: mcq("ch-sched-2", "Which statement about Linux's default scheduler for normal tasks is correct as of 2026?", ["It is a strict round robin with a fixed 10 ms slice", "It always runs the task that arrived first", "It is a real-time FIFO scheduler", "Since kernel 6.6 it is EEVDF, which replaced CFS and picks the eligible task with the earliest virtual deadline"], 3, "CFS (virtual runtime, red-black tree) ruled from 2.6.23 until Linux 6.6, where EEVDF replaced it: tasks that are owed CPU time are eligible, and the one with the earliest virtual deadline runs, which helps short-latency tasks. Real-time classes (SCHED_FIFO, SCHED_RR) are separate. As of December 2026.", mv("Deadline", "scheduler", 36)),
        soft: mcq("ch-sched-2s", "What is the goal of a 'fair' scheduler such as Linux's default for ordinary tasks?", ["Each runnable task gets a fair share of CPU time, weighted by priority (nice value)", "The first task runs forever", "Only the newest task runs", "Tasks run in alphabetical order"], 0, "Fair schedulers (classic CFS and today's EEVDF) track how much service each task has had against what its weight entitles it to, and favour the ones behind.", mv("Deadline", "scheduler", 30)),
        hint: "Nice values change a task's weight. What is a scheduler trying to keep proportional to it?",
      },
      {
        q: mcq("ch-sched-3", "A batch job uses 100% of one CPU and an interactive editor wakes briefly to handle a key press. Why does a fair scheduler still respond quickly to the editor?", ["Editors have a special hardware priority", "The editor has used little CPU, so it is owed time and is picked (or preempts) soon after it wakes", "The batch job is paused whenever a key is pressed in any program", "The scheduler ignores the batch job"], 1, "A task that sleeps a lot accumulates little service, so on wake-up it is behind its fair share and gets picked quickly. The CPU hog has consumed far more than its share and waits its turn, without any special interactive flag.", mv("Wake Up", "scheduler", 40)),
        soft: mcq("ch-sched-3s", "An editor sleeps until a key is pressed, while a compiler runs flat out. Who has used more CPU time over the last second?", ["The editor", "They have used the same", "The compiler", "Neither: both are paused"], 2, "The sleeping editor consumed almost nothing, so on wake-up it is far behind its fair share and gets to run soon.", mv("Wake Up", "scheduler", 34)),
        hint: "Compare how much CPU each of the two tasks has actually received recently.",
      },
    ],
  },
  {
    id: "ch-io",
    title: "I/O: epoll and io_uring",
    opener: "A server must handle 10,000 sockets. How do you structure the I/O?",
    links: [
      {
        q: mcq("ch-io-1", "Why is one blocking thread per connection a poor fit for 10,000 mostly idle sockets?", ["Sockets cannot be read by threads", "Blocking reads always fail", "The kernel allows only 10 threads", "Each thread costs a stack and scheduling work while mostly doing nothing"], 3, "Each thread needs a stack and kernel structures, and thousands of sleepers add scheduling and memory overhead for sockets that are mostly idle. Event-driven designs wait on many descriptors with a few threads.", mv("Scale Up", "io", 32)),
        hint: "Count the cost of ten thousand threads that spend nearly all their time asleep.",
      },
      {
        q: mcq("ch-io-2", "What does epoll let a thread do?", ["Wait for readiness on many file descriptors at once, getting back only the ones that are ready", "Read a file without ever blocking the kernel", "Copy data between sockets with no system calls", "Make disk reads faster than memory"], 0, "The thread registers descriptors once, then epoll_wait returns just the ready ones, so the cost scales with activity, not with the number of watched descriptors (unlike select/poll, which rescan the set each call). Readiness is not completion: you still call read or write afterwards.", mv("Ready List", "io", 36)),
        soft: mcq("ch-io-2s", "What does it mean when epoll reports a socket as 'readable'?", ["The data was already copied into your buffer", "A read on it would not block because data (or EOF) is available", "The peer has disconnected", "The socket is closed"], 1, "Readiness means you can now call read without blocking. You still make the call that moves the data.", mv("Ready List", "io", 30)),
        hint: "Is the wake-up telling you the work is done, or that you may now do it without waiting?",
      },
      {
        q: mcq("ch-io-3", "How does io_uring differ from epoll in model?", ["It only works for sockets", "It is the same readiness model under a new name", "You submit operations (read, write, accept...) through shared ring buffers and collect completions, so many I/Os can be queued with few or no system calls", "It runs the I/O in user space with no kernel"], 2, "epoll reports readiness and you then issue the syscall. io_uring is completion based: submission and completion queues are shared with the kernel, operations are batched, and with polling modes a busy server can submit with very few syscalls. It also covers regular file I/O. As of December 2026 it is widely used but often restricted in sandboxes because of its attack surface.", mv("Ring Buffer", "io", 40)),
        soft: mcq("ch-io-3s", "What is the main idea of io_uring's two shared rings?", ["One ring for reads and one for writes", "Rings that hold the file's data on disk", "A ring of CPUs", "One queue to submit requests and one to receive their completions"], 3, "Requests go into a submission queue and results come back on a completion queue, both shared with the kernel, so many operations can be batched per system call.", mv("Ring Buffer", "io", 34)),
        hint: "epoll tells you when to act. What if you instead handed the kernel the whole job and asked to be told when it finished?",
      },
    ],
  },
];
