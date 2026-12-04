import type { Lesson } from "./lessons";
import { outcomes, MESSAGE_PASSING, MESSAGE_PASSING_RELEASE } from "@/game/sim/atomics";
import { alternatingWrites, coherenceMisses, runFutex } from "@/game/sim/contention";
import { casLockstepAttempts, rcuGracePeriod } from "@/game/sim/lockfree";

/**
 * Gym 11 lessons: the memory model and lock-free programming (as of December
 * 2026). Original wording; facts follow the C++11 and Linux-kernel memory
 * models, MESI-style coherence, Treiber/Michael-Scott CAS structures, the RCU
 * documentation's grace-period rule and Drepper's futex mutex. Every quick
 * check is re-solved in tests/lockfreeGym.test.ts. Registered in box 9.2c.
 */
const SMOVE = { name: "Recall", type: "sync", power: 30 } as const;
const MMOVE = { name: "Recall", type: "memory", power: 30 } as const;

const MP_RELAXED = outcomes(MESSAGE_PASSING, "relaxed", ["data", "flag"]).length - outcomes(MESSAGE_PASSING_RELEASE, "relaxed", ["data", "flag"]).length;
const FALSE_SHARE_MISSES = coherenceMisses(alternatingWrites(0, 8, 50));
const GRACE = rcuGracePeriod(100, [
  { name: "R1", start: 40, end: 130 },
  { name: "R2", start: 90, end: 180 },
  { name: "R3", start: 110, end: 400 },
  { name: "R4", start: 10, end: 60 },
]).freeAt;
const FUTEX_SYSCALLS = (() => {
  const r = runFutex([
    { t: "A", op: "lock" },
    { t: "B", op: "lock" },
    { t: "C", op: "lock" },
    { t: "A", op: "unlock" },
    { t: "B", op: "unlock" },
    { t: "C", op: "unlock" },
  ]);
  return r.waits + r.wakes;
})();

export const LOCKFREE_LESSONS: Lesson[] = [
  {
    id: "lf-order",
    gym: "lockfree",
    title: "Memory ordering: acquire and release",
    pages: [
      {
        heading: "Why your code does not run in order",
        body: [
          "Compilers move and merge memory accesses, and CPUs buffer stores and let later loads run early. Each core still looks sequential to itself, but another core can see its writes in a different order. That is invisible until two threads communicate without a lock.",
          "x86 is fairly strict (total store order: the one reordering is a later load passing an earlier store to a different address). ARM and POWER are weaker and may reorder most pairs. Code that works on x86 by luck can break on a phone or an Apple-silicon Mac.",
        ],
        diagram: "ordering",
      },
      {
        heading: "Release and acquire",
        body: [
          "A release store says: every write I made before this one is visible to anyone who sees this value. An acquire load says: after reading this value, I will see everything written before the matching release. The pair publishes data safely: write `data`, then release-store `flag`; the reader acquire-loads `flag`, and if it sees 1, `data` is there.",
          "`memory_order_seq_cst` (the C++ default) adds a single global order of all such operations and is the easiest to reason about; it costs a full fence on stores on most CPUs. `relaxed` gives atomicity only and no ordering: fine for a statistics counter, wrong for publishing data. The Linux kernel names these `smp_store_release()`, `smp_load_acquire()`, `READ_ONCE()` and `WRITE_ONCE()`, and has its own memory model (LKMM).",
        ],
      },
    ],
    check: {
      id: "lesson-lf-mp",
      kind: "numeric",
      prompt: "Message passing: the writer stores data=1 then flag=1; the reader loads flag into r1 then data into r2. On a relaxed-memory machine, how many more (r1, r2) results are possible with a plain flag store than with a release store?",
      answer: MP_RELAXED,
      unit: "outcomes",
      explain: "The extra result is r1=1, r2=0: the reader saw the flag but not the data, because the plain stores reached memory in the other order. A release store forbids exactly that one.",
      move: SMOVE,
    },
  },
  {
    id: "lf-cache",
    gym: "lockfree",
    title: "Cache coherence and false sharing",
    pages: [
      {
        heading: "One writer per line",
        body: [
          "Caches move data in lines (64 bytes on most x86 and many ARM cores; some Apple cores use 128). A coherence protocol such as MESI lets many cores read a line, but a writer must first get it exclusively, which invalidates every other copy. A write to a line another core owns is a cache miss, even if the CPUs never touch the same variable.",
        ],
        diagram: "falseshare",
      },
      {
        heading: "False sharing and the cure",
        body: [
          "False sharing is two unrelated variables on one line, written by different cores: the line ping-pongs between the cores and each write pays a miss. Per-thread counters packed into an array are the classic case.",
          "Fix it by padding or aligning each hot variable to its own line (`alignas(64)`, or `____cacheline_aligned_in_smp` in the kernel), or by using per-CPU data that is summed only when read. The cost is memory, so pad only what is both hot and written from several cores.",
        ],
      },
    ],
    check: {
      id: "lesson-lf-falseshare",
      kind: "numeric",
      prompt: "Two cores take turns incrementing two separate 8-byte counters stored at addresses 0 and 8, 50 times each (100 writes in total). With one 64-byte line each write finds the line owned by the other core. How many write misses?",
      answer: FALSE_SHARE_MISSES,
      unit: "misses",
      explain: "Addresses 0 and 8 share line 0. After the first write, ownership flips on every write, so all 100 writes miss. Moving the counters 64 bytes apart would leave 2 misses (the first write to each line).",
      move: MMOVE,
    },
  },
  {
    id: "lf-cas",
    gym: "lockfree",
    title: "CAS, lock-free and ABA",
    pages: [
      {
        heading: "Compare and swap",
        body: [
          "`compare_exchange(addr, expected, new)` writes `new` only if the location still holds `expected`, and reports whether it did, in one atomic step. A CAS loop reads the value, computes the update, then CASes; if another thread got in first the CAS fails and the loop retries with the fresh value.",
          "An algorithm is lock-free if some thread always makes progress, even when others are suspended. It is wait-free if every thread finishes in a bounded number of its own steps. Obstruction-free is weaker still. A spinlock is none of these: if the holder is descheduled, nobody moves. Under heavy contention a CAS loop wastes work: with N threads fighting for one counter, each round has exactly one winner.",
        ],
        diagram: "cas",
      },
      {
        heading: "The ABA problem",
        body: [
          "CAS only checks that the value is the same, not that nothing happened. A pop in a lock-free stack reads `head = A`, `A.next = B`, and is paused. Meanwhile others pop A, pop B, free B and push A back. The CAS(head, A, B) now succeeds and installs a freed B as the head.",
          "Cures: pair the pointer with a version counter so a reused address still differs (tagged pointers, or a double-width CAS), or never free memory a reader may still use: hazard pointers, epoch schemes or RCU.",
        ],
      },
    ],
    check: {
      id: "lesson-lf-casattempts",
      kind: "numeric",
      prompt: "Four threads each add 1 to one counter with a CAS loop, all in lockstep: every round, all threads still pending read the same value and try the CAS once; one succeeds. How many CAS attempts in total until all four are done?",
      answer: casLockstepAttempts(4).attempts,
      unit: "attempts",
      explain: "Round 1 has 4 attempts (1 wins), round 2 has 3, round 3 has 2, round 4 has 1: 4+3+2+1 = 10 attempts, 6 of them failures. Contention makes the work grow roughly with N squared.",
      move: SMOVE,
    },
  },
  {
    id: "lf-rcu",
    gym: "lockfree",
    title: "RCU and hazard pointers",
    pages: [
      {
        heading: "Read-copy-update",
        body: [
          "RCU makes reads nearly free. Readers walk a structure inside `rcu_read_lock()` / `rcu_read_unlock()` with no locks and no writes to shared memory. A writer builds a modified copy, publishes it with `rcu_assign_pointer()` (a release store), and then must not free the old version until every reader that could still hold it is gone.",
          "That wait is a grace period: `synchronize_rcu()` blocks until every reader that began before the unlink has left its read-side section (readers that start later cannot see the old object). `call_rcu()` or `kfree_rcu()` do the free later without blocking. Read-side sections in classic RCU must not sleep; SRCU allows it. Routing tables, dentry lookup and many list walks in Linux rely on RCU.",
        ],
      },
      {
        heading: "Hazard pointers",
        body: [
          "A reader publishes the address it is about to use in a per-thread hazard slot, then re-reads the shared pointer to check it did not change; if it did, it retries. A writer unlinks a node, puts it on a retired list, and later frees only the retired nodes that no hazard slot holds.",
          "RCU is cheapest for readers but can delay freeing behind a slow reader; hazard pointers give per-object protection and bounded garbage, at the price of a store and a fence on every protected read.",
        ],
      },
    ],
    check: {
      id: "lesson-lf-grace",
      kind: "numeric",
      prompt: "A writer unlinks an object at t=100 and calls synchronize_rcu(). Readers (enter to exit): R1 40 to 130, R2 90 to 180, R3 110 to 400, R4 10 to 60. At what time is the earliest safe moment to free it?",
      answer: GRACE,
      unit: "t",
      explain: "R4 already left, and R3 began after the unlink so it cannot see the old object. Only R1 and R2 were inside at t=100, so the grace period ends when the last of them leaves: t=180.",
      move: SMOVE,
    },
  },
  {
    id: "lf-futex",
    gym: "lockfree",
    title: "Futex: locks without the syscall",
    pages: [
      {
        heading: "Fast path in user space",
        body: [
          "A modern mutex is a word in user memory. Locking an uncontended mutex is one atomic compare-and-swap, and unlocking one atomic exchange: no system call at all. Only contention reaches the kernel.",
          "On contention the thread calls `futex(FUTEX_WAIT, addr, expected)`. The kernel puts it to sleep only if the word still equals `expected`, checked atomically with queueing, which closes the lost-wakeup window. The unlocker calls `FUTEX_WAKE` when the word says someone may be sleeping.",
        ],
        diagram: "futex",
      },
      {
        heading: "What this means for performance",
        body: [
          "Short critical sections with little contention cost a couple of atomic instructions. When contended, a pthread mutex can spin briefly before sleeping, because a sleep and wake costs thousands of cycles. Condition variables, semaphores, `std::mutex` and Go's runtime locks all end in futex calls on Linux.",
        ],
      },
    ],
    check: {
      id: "lesson-lf-futex",
      kind: "numeric",
      prompt: "Threads A, B and C call lock() on one futex mutex in that order (A gets it, B and C queue), then A, B and C unlock in that order. Use the simple two-state-plus-sleepers futex mutex (word 0 free, 1 locked, 2 locked with possible sleepers). Counting futex WAIT and WAKE calls only, how many futex system calls?",
      answer: FUTEX_SYSCALLS,
      unit: "calls",
      explain: "A locks with no syscall. B and C each make one FUTEX_WAIT (2). A's unlock sees sleepers and wakes B (1); B's unlock wakes C (1). C took the lock through the contended path, so the word reads 2 and its unlock also issues a wake that finds nobody (1): the cost of this simple design. 2 + 3 = 5.",
      move: SMOVE,
    },
  },
];
