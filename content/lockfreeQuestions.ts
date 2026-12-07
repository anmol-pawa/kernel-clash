import type { Mcq } from "./demo";
import type { Question } from "@/game/engine/question";
import type { MoveType } from "@/game/engine/types";
import { casLockstepAttempts, countersPerLine, hazardScan, packedLines } from "@/game/sim/lockfree";
import { runFutex } from "@/game/sim/contention";

/**
 * Gym 11, "Memory model and lock-free": six boss questions plus the authored
 * pool (as of December 2026). Keys are re-checked independently in
 * tests/lockfreeGym.test.ts; numbers come from `game/sim/lockfree.ts`.
 */
const mv = (name: string, type: MoveType, power: number) => ({ name, type, power });

export const LOCKFREE_BOSS: Mcq[] = [
  {
    id: "lf-release-pair",
    prompt: "A writer fills a buffer, then does flag.store(1, memory_order_release). What must the reader do for the buffer contents to be guaranteed visible?",
    options: ["Read the buffer twice", "Load the flag with memory_order_acquire and see the value 1", "Call sleep() before reading the buffer", "Nothing: release alone is enough on any CPU"],
    answer: 1,
    explain: "Release and acquire work as a pair. The acquire load that reads the released value synchronizes with it, so everything written before the release is visible afterwards. A release store alone orders only the writer's side.",
    move: mv("Acquire Strike", "memory", 36),
  },
  {
    id: "lf-false-share",
    prompt: "Eight threads each increment their own counter in a plain int array and the program scales badly. Nothing is shared logically. What is the most likely cause?",
    options: ["Integer overflow", "A kernel scheduler bug", "False sharing: the counters sit on the same cache lines, so cores keep invalidating each other", "The array is stored in swap"],
    answer: 2,
    explain: "Sixteen 4-byte ints fit in one 64-byte line. Each write needs the line exclusively, so the line bounces between cores. Padding each counter to its own line, or using per-thread data summed at the end, removes the traffic.",
    move: mv("Line Bounce", "memory", 36),
  },
  {
    id: "lf-aba",
    prompt: "A lock-free stack pop reads head=A and next=B, is paused, and other threads pop A, pop B (freeing it) and push A back. What does the paused thread's CAS(head, A, B) do?",
    options: ["It fails, because A changed", "It fails, because B was freed", "It succeeds, and head now points at the freed B", "It blocks until the stack is quiet"],
    answer: 2,
    explain: "CAS sees head == A again, so it succeeds, although the stack changed in between. That is the ABA problem. A version tag next to the pointer, or hazard pointers or RCU keeping B alive, prevents it.",
    move: mv("ABA Trap", "memory", 38),
  },
  {
    id: "lf-rcu-reader",
    prompt: "Why are RCU reads so cheap compared with taking a reader-writer lock?",
    options: ["Readers take no lock and write no shared memory; the writer waits for old readers before freeing", "Readers copy the whole structure first", "RCU disables all interrupts globally", "Writers are never allowed to run"],
    answer: 0,
    explain: "A reader only marks a read-side section (often just disabling preemption) and follows pointers. Writers publish a new version and then wait out a grace period before freeing the old one, so the cost moves to the update side.",
    move: mv("Quiet Read", "memory", 38),
  },
  {
    id: "lf-futex-fast",
    prompt: "A thread locks and unlocks a pthread mutex that nobody else is using. How many system calls does that cost on Linux?",
    options: ["Two: one to lock and one to unlock", "One: futex(FUTEX_WAKE)", "Two futex calls, plus one for the scheduler", "None: the uncontended path is a user-space atomic operation"],
    answer: 3,
    explain: "The mutex is a word in user memory. Locking is an atomic compare-and-swap and unlocking an atomic exchange. The kernel gets involved (futex wait and wake) only when the lock is contended.",
    move: mv("Fast Path", "process", 36),
  },
  {
    id: "lf-lockfree-def",
    prompt: "Which statement best defines a lock-free algorithm?",
    options: ["It uses no atomic instructions", "Every thread finishes each operation in a bounded number of its own steps", "It never allocates memory", "Whenever threads run, at least one makes progress, even if others are suspended"],
    answer: 3,
    explain: "Lock-free means system-wide progress: a stalled or descheduled thread cannot block the rest. The stronger wait-free property bounds every thread's own steps. Lock-free code relies on atomics such as CAS.",
    move: mv("Progress Guarantee", "memory", 38),
  },
];

export const LOCKFREE_EXTRA: Question[] = [
  {
    id: "lf-relaxed-counter",
    prompt: "A statistics counter is bumped from many threads and read once at shutdown. Which memory order is enough for the increments?",
    options: ["memory_order_relaxed: atomicity is all that is needed", "memory_order_release on every increment", "memory_order_acquire on every increment", "None: a plain int is fine"],
    answer: 0,
    explain: "No other data depends on the counter, so no ordering is needed, only atomicity. A plain int would be a data race (undefined behaviour in C++), and heavier orders just cost more.",
    move: mv("Relaxed Add", "memory", 30),
  },
  {
    id: "lf-x86-reorder",
    prompt: "Which reordering does x86 (total store order) allow that sequential consistency would not?",
    options: ["A later store passing an earlier store", "A later load passing an earlier store to a different address", "A load passing an earlier load", "None: x86 is sequentially consistent"],
    answer: 1,
    explain: "Stores wait in a store buffer, so a later load can complete before an earlier store is visible. That is why the store-buffering litmus test (both threads store, then load the other's variable) can give 0 and 0 on x86 unless a full fence is added.",
    move: mv("Store Buffer", "memory", 34),
  },
  {
    id: "lf-weak-cas",
    prompt: "Why does compare_exchange_weak sit inside a loop?",
    options: ["It may fail spuriously even when the value matched, which suits LL/SC machines", "It always blocks until the value matches", "It only works on pointers", "It sleeps between attempts"],
    answer: 0,
    explain: "On load-linked/store-conditional CPUs a CAS can fail for reasons other than a changed value. The weak form allows that and is cheaper; in a retry loop the occasional extra iteration is harmless. compare_exchange_strong does not fail spuriously.",
    move: mv("Weak Swap", "memory", 32),
  },
  {
    id: "lf-spinlock-lockfree",
    prompt: "Is a test-and-set spinlock a lock-free algorithm?",
    options: ["Yes, because it uses an atomic instruction", "Yes, because threads never sleep", "Only on x86", "No: if the holder is descheduled inside the critical section, no other thread can progress"],
    answer: 3,
    explain: "Lock-freedom is about progress under any scheduling. A lock holder that is preempted blocks everyone, so a spinlock is blocking even though it spins in user space and uses atomics.",
    move: mv("Blocking Check", "memory", 32),
  },
  {
    id: "lf-aba-fixes",
    kind: "multi",
    prompt: "Which techniques prevent the ABA problem in a lock-free stack? Pick all.",
    options: ["Pair the pointer with a version counter and CAS both", "Hazard pointers that stop a node being freed while a reader holds it", "Use memory_order_relaxed on the CAS", "Reclaim nodes with RCU or epochs, so a node cannot be reused while a reader may hold it"],
    answers: [0, 1, 3],
    explain: "The tag makes a recycled address look different; hazard pointers and RCU or epochs stop the node being recycled while anyone can still use it. Changing the memory order does not change what CAS compares.",
    move: mv("ABA Guard", "memory", 36),
  },
  {
    id: "lf-false-share-fix",
    kind: "multi",
    prompt: "Which changes reduce false sharing between per-thread counters? Pick all.",
    options: ["Align each counter to its own 64-byte cache line", "Keep per-thread counters and add them up only when someone reads", "Replace the counters with one shared atomic that all threads increment", "Declare the counters volatile"],
    answers: [0, 1],
    explain: "Padding gives each counter its own line, and per-thread or per-CPU counters summed on read keep writes local. One shared atomic makes every increment fight for a single line, and volatile only stops compiler caching, not cache-line bouncing.",
    move: mv("Pad Out", "memory", 34),
  },
  {
    id: "lf-rcu-writer",
    kind: "multi",
    prompt: "Which of these are true of RCU in the Linux kernel? Pick all.",
    options: ["Readers may run while a writer updates", "A writer can free the old object as soon as it publishes the new pointer", "synchronize_rcu() waits for pre-existing readers to finish", "Classic RCU read-side sections may sleep freely"],
    answers: [0, 2],
    explain: "Readers and writers proceed together, and the writer waits for a grace period (synchronize_rcu) or defers the free (call_rcu). Freeing at once would hand old readers a dangling pointer, and ordinary RCU readers must not block; SRCU is the sleepable variant.",
    move: mv("Grace Period", "memory", 36),
  },
  {
    id: "lf-hazard-order",
    kind: "order",
    prompt: "Put a hazard-pointer protected read in order.",
    steps: [
      "Load the shared pointer into a local",
      "Publish the local pointer in this thread's hazard slot",
      "Re-read the shared pointer and compare with the local",
      "If they match, use the object safely; otherwise retry from the start",
      "Clear the hazard slot when done",
    ],
    explain: "The re-check after publishing is what makes it safe: if the pointer is unchanged, the writer's later scan of hazard slots will see the published address and keep the node. Without the re-check the node could be freed between the load and the publish.",
    move: mv("Hazard Read", "memory", 36),
  },
  {
    id: "lf-rcu-update",
    kind: "order",
    prompt: "Put an RCU list-node replacement in order.",
    steps: [
      "Allocate and fill in a new copy of the node",
      "Publish it with rcu_assign_pointer()",
      "Wait for a grace period (synchronize_rcu())",
      "Free the old node",
    ],
    explain: "Readers see either the old node or the fully built new one. Only after every pre-existing reader has left (the grace period) is the old copy safe to free.",
    move: mv("Copy Update", "memory", 36),
  },
  {
    id: "lf-futex-order",
    kind: "order",
    prompt: "Put a contended futex mutex lock-then-unlock in order.",
    steps: [
      "The thread's atomic compare-and-swap on the lock word fails",
      "It marks the word as contended and calls futex(FUTEX_WAIT)",
      "The kernel puts it to sleep because the word still has the expected value",
      "The holder unlocks and calls futex(FUTEX_WAKE)",
      "The sleeper wakes and retries taking the lock",
    ],
    explain: "The kernel checks the word and queues the sleeper under one lock, so a wake cannot slip between the check and the sleep. The retry on wakeup handles another thread grabbing the lock first.",
    move: mv("Sleep Wake", "process", 34),
  },
  {
    id: "lf-num-cas",
    kind: "numeric",
    prompt: "Six threads each increment one counter with a CAS loop, in lockstep rounds where one thread wins per round and the others retry. How many CAS attempts in total?",
    answer: casLockstepAttempts(6).attempts,
    unit: "attempts",
    explain: "6 + 5 + 4 + 3 + 2 + 1 = 21 attempts, 15 of them failures. Contention on one word makes the wasted work grow with the square of the thread count.",
    move: mv("Retry Storm", "memory", 34),
  },
  {
    id: "lf-num-lines",
    kind: "numeric",
    prompt: "A program keeps one 4-byte counter per thread in a packed array for 32 threads. With 64-byte cache lines, how many lines does the array span?",
    answer: packedLines(32, 4),
    unit: "lines",
    explain: "32 x 4 = 128 bytes, which is 2 lines. Sixteen threads' counters share each line, so every write by one of them invalidates the other fifteen.",
    move: mv("Line Count", "memory", 32),
  },
  {
    id: "lf-num-hazard",
    kind: "numeric",
    prompt: "A thread has retired nodes at addresses 10, 20, 30, 40 and 50. The hazard slots currently hold 20, 40 and 99 (and one empty slot). How many of the retired nodes can be freed right now?",
    answer: hazardScan([10, 20, 30, 40, 50], [20, 40, 99, null]).freed.length,
    unit: "nodes",
    explain: "20 and 40 are protected by hazard slots and must wait. 99 is not retired, so it does not matter. 10, 30 and 50 can be freed: 3 nodes.",
    move: mv("Hazard Scan", "memory", 34),
  },
  {
    id: "lf-num-futex",
    kind: "numeric",
    prompt: "A thread locks and unlocks an uncontended futex-based mutex 1,000 times. How many futex system calls does it make?",
    answer: (() => {
      const ops = Array.from({ length: 1000 }, () => [{ t: "A", op: "lock" as const }, { t: "A", op: "unlock" as const }]).flat();
      const r = runFutex(ops);
      return r.waits + r.wakes;
    })(),
    unit: "calls",
    explain: "None. Each lock is one atomic compare-and-swap (0 to 1) and each unlock one atomic store (1 to 0), all in user space. The kernel is only called when there is contention.",
    move: mv("Zero Calls", "process", 32),
  },
  {
    id: "lf-num-per-line",
    kind: "numeric",
    prompt: "How many 8-byte per-thread counters fit in one 64-byte cache line when packed together?",
    answer: countersPerLine(8),
    unit: "counters",
    explain: "64 / 8 = 8 counters. If eight threads each own one of them, all eight are writing to the same line.",
    move: mv("Pack Count", "memory", 30),
  },
];
