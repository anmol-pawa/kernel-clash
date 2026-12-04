/**
 * Lock-free and memory-model helpers for Gym 11 (as of December 2026).
 * Small, pure models of: CAS-retry contention, RCU grace periods, hazard
 * pointers and padding against false sharing. The memory-order litmus tests
 * live in `atomics.ts`, the lock-free stack's ABA in `abaScenario`, and the
 * futex fast path in `contention.ts`.
 *
 * Facts follow the RCU documentation's model (a grace period ends once every
 * reader that began before the update has left its read-side critical section)
 * and Michael, "Hazard Pointers" (2004: a retired node may be freed only when
 * no hazard slot holds its address).
 */

/**
 * `threads` threads each add 1 to one shared counter with a CAS loop
 * (read, compute, compareAndSwap), all in lockstep: every round all remaining
 * threads read the same value, so exactly one CAS wins and the rest retry.
 * Returns the total CAS attempts (successes + failures) until all are done.
 */
export function casLockstepAttempts(threads: number): { attempts: number; failures: number } {
  let value = 0;
  let pending = threads;
  let attempts = 0;
  while (pending > 0) {
    const seen = value; // everyone still pending reads the same value
    let won = false;
    for (let i = 0; i < pending; i++) {
      attempts++;
      if (!won && value === seen) {
        value = seen + 1; // first CAS of the round succeeds
        won = true;
      }
    }
    pending--;
  }
  return { attempts, failures: attempts - threads };
}

export interface RcuReader {
  name: string;
  /** time the reader entered rcu_read_lock() */
  start: number;
  /** time it left rcu_read_unlock() */
  end: number;
}

/**
 * When may the writer free the old object? The writer unlinks it at
 * `unlinkAt` and calls synchronize_rcu(). Readers that started after the
 * unlink cannot see it; readers that started before and are still inside
 * (end > unlinkAt) must finish first. Returns the earliest time it is safe
 * to free, and which readers it had to wait for.
 */
export function rcuGracePeriod(unlinkAt: number, readers: readonly RcuReader[]): { freeAt: number; waitedFor: string[] } {
  const old = readers.filter((r) => r.start <= unlinkAt && r.end > unlinkAt);
  return { freeAt: old.reduce((t, r) => Math.max(t, r.end), unlinkAt), waitedFor: old.map((r) => r.name) };
}

/** Can a reader that entered at `start` and leaves at `end` still touch the old object at time `t`? */
export const rcuReaderMayHold = (unlinkAt: number, r: RcuReader, t: number): boolean => r.start <= unlinkAt && t >= r.start && t < r.end;

/**
 * Hazard pointers: of the retired addresses, which can be freed right now?
 * A node is protected if any thread's hazard slot holds its address.
 * Returns the freeable addresses (retired order) and the ones that must wait.
 */
export function hazardScan(retired: readonly number[], hazardSlots: readonly (number | null)[]): { freed: number[]; kept: number[] } {
  const hot = new Set(hazardSlots.filter((h): h is number => h !== null));
  return { freed: retired.filter((a) => !hot.has(a)), kept: retired.filter((a) => hot.has(a)) };
}

/** Bytes each of `n` per-thread counters of `size` bytes occupies when padded to cache lines. */
export const paddedBytes = (n: number, lineBytes = 64): number => n * lineBytes;

/** How many cache lines do `n` packed counters of `size` bytes span (from offset 0)? */
export const packedLines = (n: number, size: number, lineBytes = 64): number => Math.ceil((n * size) / lineBytes);

/** How many counters of `size` bytes share each 64-byte line when packed? */
export const countersPerLine = (size: number, lineBytes = 64): number => Math.floor(lineBytes / size);
