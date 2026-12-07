import type { Generator, McqQ, NumericQ } from "@/game/engine/question";
import { MESSAGE_PASSING, MESSAGE_PASSING_RELEASE, STORE_BUFFERING, STORE_BUFFERING_FENCED, outcomes, type Model } from "@/game/sim/atomics";
import { alternatingWrites, coherenceMisses, runFutex } from "@/game/sim/contention";
import { casLockstepAttempts, hazardScan, rcuGracePeriod, type RcuReader } from "@/game/sim/lockfree";
import { rng } from "@/lib/rng";

/**
 * Seeded problems for Gym 11 (as of December 2026). Answers come from the
 * simulators in `game/sim/{lockfree,atomics,contention}.ts`;
 * tests/lockfreeGym.test.ts re-solves each one from its prompt text.
 */
const mv = (name: string, type: "sync" | "memory" | "process", power: number) => ({ name, type, power });

export const casAttemptsGen: Generator = {
  id: "gen-lf-cas-attempts",
  topic: "CAS retry loops under contention",
  make(seed): NumericQ {
    const r = rng(seed ^ 0xca51);
    const n = r.int(3, 12);
    const { attempts, failures } = casLockstepAttempts(n);
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `${n} threads each add 1 to one shared counter with a CAS loop. They run in lockstep: in every round all still-pending threads read the same value and try one CAS, and exactly one succeeds. How many CAS attempts happen in total?`,
      answer: attempts,
      unit: "attempts",
      explain: `Round k has ${n} - k + 1 attempts, so the total is ${n} + ... + 1 = ${attempts}. ${n} of them succeed and ${failures} fail and retry: contention on one word wastes work roughly in proportion to N squared.`,
      move: mv("Retry Storm", "memory", 34),
    };
  },
};

export const rcuGraceGen: Generator = {
  id: "gen-lf-rcu-grace",
  topic: "RCU grace period",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x2c0);
    const unlinkAt = r.int(5, 12) * 10;
    const readers: RcuReader[] = [];
    const names = ["R1", "R2", "R3", "R4", "R5"];
    for (const name of names) {
      const start = r.int(1, 18) * 10 - 5;
      readers.push({ name, start, end: start + r.int(2, 12) * 10 });
    }
    // make sure at least two readers straddle the unlink so the answer needs a max
    readers[0] = { name: "R1", start: unlinkAt - 30, end: unlinkAt + 25 + r.int(0, 5) * 10 };
    readers[1] = { name: "R2", start: unlinkAt - 10, end: unlinkAt + 15 + r.int(0, 5) * 10 };
    const { freeAt, waitedFor } = rcuGracePeriod(unlinkAt, readers);
    const list = readers.map((x) => `${x.name} ${x.start}-${x.end}`).join(", ");
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `A writer unlinks an object at t=${unlinkAt} and calls synchronize_rcu(). Readers (rcu_read_lock to rcu_read_unlock): ${list}. At what time t is the earliest safe moment to free the old object?`,
      answer: freeAt,
      unit: "t",
      explain: `Only readers that began at or before t=${unlinkAt} and were still inside it can hold the old object: ${waitedFor.join(", ")}. The grace period ends when the last of them leaves, t=${freeAt}. Readers that started later see the new pointer.`,
      move: mv("Grace Period", "memory", 36),
    };
  },
};

export const hazardGen: Generator = {
  id: "gen-lf-hazard",
  topic: "Hazard pointers: what can be freed",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x4a2d);
    const retired = r.shuffle([10, 20, 30, 40, 50, 60, 70, 80]).slice(0, r.int(4, 7)).sort((a, b) => a - b);
    const slots: (number | null)[] = [];
    for (let i = 0; i < 4; i++) {
      const k = r.int(0, 2);
      slots.push(k === 0 ? null : k === 1 ? r.pick(retired) : 90 + i);
    }
    const { freed } = hazardScan(retired, slots);
    const held = slots.map((s, i) => `T${i + 1}: ${s === null ? "empty" : s}`).join(", ");
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `A thread has retired nodes at addresses ${retired.join(", ")}. The hazard slots hold ${held}. How many retired nodes can be freed right now?`,
      answer: freed.length,
      unit: "nodes",
      explain: `A retired node may be freed only if no hazard slot holds its address. Freeable: ${freed.length ? freed.join(", ") : "none"}. Slots holding other addresses (not retired here) do not matter, and the rest of the retired list waits for the next scan.`,
      move: mv("Hazard Scan", "memory", 34),
    };
  },
};

export const falseShareGen: Generator = {
  id: "gen-lf-false-share",
  topic: "False sharing: write misses",
  make(seed): NumericQ {
    const r = rng(seed ^ 0xf5);
    const size = r.pick([4, 8]);
    const rounds = r.pick([10, 25, 50, 100]);
    const gap = r.pick([size, size * 2, 56, 64, 128]);
    const a = 0;
    const b = a + gap;
    const misses = coherenceMisses(alternatingWrites(a, b, rounds));
    const same = Math.floor(a / 64) === Math.floor(b / 64);
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `Core 0 and core 1 take turns writing their own ${size}-byte counter, ${rounds} writes each. The counters are at byte addresses ${a} and ${b}; cache lines are 64 bytes and a write misses unless this core already owns the line exclusively. How many write misses in total?`,
      answer: misses,
      unit: "misses",
      explain: same
        ? `Both counters are on line ${Math.floor(a / 64)}, so ownership flips on every write: all ${2 * rounds} writes miss.`
        : `The counters are on different lines (${Math.floor(a / 64)} and ${Math.floor(b / 64)}), so each core misses only on its first write: 2 misses.`,
      move: mv("Line Bounce", "memory", 34),
    };
  },
};

export const futexCallsGen: Generator = {
  id: "gen-lf-futex-calls",
  topic: "Futex mutex: system calls",
  make(seed): NumericQ {
    const r = rng(seed ^ 0xf07);
    const n = r.int(2, 4);
    const names = ["A", "B", "C", "D"].slice(0, n);
    const ops = [...names.map((t) => ({ t, op: "lock" as const })), ...names.map((t) => ({ t, op: "unlock" as const }))];
    const res = runFutex(ops);
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `Threads ${names.join(", ")} call lock() on one futex mutex in that order (${names[0]} gets it, the rest queue and sleep). Then ${names.join(", ")} unlock in that order. The mutex is the usual three-state word (0 free, 1 locked, 2 locked with possible sleepers). How many futex WAIT plus WAKE system calls happen?`,
      answer: res.waits + res.wakes,
      unit: "calls",
      explain: `${res.waits} FUTEX_WAIT calls (every thread that finds the lock taken), plus ${res.wakes} FUTEX_WAKE calls: the holder wakes the next sleeper, and the last thread, which took the lock through the contended path, still sees state 2 and issues one wake that finds nobody. Uncontended lock and unlock make no call.`,
      move: mv("Sleep Wake", "process", 34),
    };
  },
};

/** Is a given outcome possible? Message passing and store buffering under three machine models. */
export const litmusGen: Generator = {
  id: "gen-lf-litmus",
  topic: "Memory-model litmus tests",
  make(seed): McqQ {
    const r = rng(seed ^ 0x717);
    const mp = r.next() < 0.5;
    const model: Model = r.pick(["sc", "tso", "relaxed"] as Model[]);
    const modelName = { sc: "a sequentially consistent machine", tso: "x86 (total store order)", relaxed: "a relaxed machine such as ARM, with plain stores" }[model];
    const fixed = r.next() < 0.5;
    const threads = mp ? (fixed ? MESSAGE_PASSING_RELEASE : MESSAGE_PASSING) : fixed ? STORE_BUFFERING_FENCED : STORE_BUFFERING;
    const vars = mp ? ["data", "flag"] : ["x", "y"];
    const out = outcomes(threads, model, vars);
    const all = ["r1=0 r2=0", "r1=0 r2=1", "r1=1 r2=0", "r1=1 r2=1"];
    const target = mp ? "r1=1 r2=0" : "r1=0 r2=0";
    const possible = out.includes(target);
    const desc = mp
      ? `Thread 1 stores data=1 then ${fixed ? "release-stores" : "plain-stores"} flag=1. Thread 2 loads flag into r1, then loads data into r2.`
      : `Thread 1 stores x=1${fixed ? ", issues a full fence," : ""} then loads y into r1. Thread 2 stores y=1${fixed ? ", issues a full fence," : ""} then loads x into r2.`;
    const options = r.shuffle(["Possible", "Impossible", "Possible only if a thread is preempted", "Possible only on multi-socket machines"]);
    const correct = possible ? "Possible" : "Impossible";
    return {
      id: `${this.id}#${seed}`,
      prompt: `All variables start at 0 on ${modelName}. ${desc} Can the final result be ${target.replace(" ", ", ")}?`,
      options,
      answer: options.indexOf(correct),
      explain: `Enumerating every schedule of this model gives ${out.length} results: ${out.map((o) => o.replace(" ", ",")).join(" | ")} (of ${all.length} conceivable). ${target.replace(" ", ", ")} is ${possible ? "among them" : "not among them"}.`,
      move: mv("Litmus Test", "memory", 36),
    };
  },
};

export const LOCKFREE_GENERATORS: Generator[] = [casAttemptsGen, rcuGraceGen, hazardGen, falseShareGen, futexCallsGen, litmusGen];
