import { describe, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { LOCKFREE_BOSS, LOCKFREE_BUGSPOT, LOCKFREE_EXTRA, LOCKFREE_FILL, LOCKFREE_GYM_ID, LOCKFREE_LESSONS, LOCKFREE_POOL, LOCKFREE_TOPICS } from "@/content/lockfreeGym";
import { LOCKFREE_GENERATORS } from "@/content/lockfreeGenerators";
import { POOLS } from "@/content/pools";
import { GYM_QUESTIONS } from "@/content/gymQuestions";
import { grade, kindOf, questionProblems, type McqQ, type MultiQ, type NumericQ, type OrderQ, type Question } from "@/game/engine/question";
import { MOVE_TYPES } from "@/game/engine/types";
import { abaScenario, MESSAGE_PASSING, MESSAGE_PASSING_RELEASE, outcomes, STORE_BUFFERING, STORE_BUFFERING_FENCED } from "@/game/sim/atomics";
import { alternatingWrites, coherenceMisses } from "@/game/sim/contention";
import { casLockstepAttempts, countersPerLine, hazardScan, packedLines, paddedBytes, rcuGracePeriod, rcuReaderMayHold } from "@/game/sim/lockfree";
import { explore, isSafe, type Op, type Program } from "@/game/sim/threads";

describe("lock-free simulators", () => {
  it("CAS lockstep attempts are triangular numbers", () => {
    for (let n = 1; n <= 12; n++) {
      expect(casLockstepAttempts(n).attempts).toBe((n * (n + 1)) / 2);
      expect(casLockstepAttempts(n).failures).toBe((n * (n - 1)) / 2);
    }
    expect(casLockstepAttempts(0).attempts).toBe(0);
  });
  it("RCU grace period ends when the last pre-existing reader leaves", () => {
    const readers = [
      { name: "a", start: 0, end: 50 },
      { name: "b", start: 80, end: 120 },
      { name: "c", start: 90, end: 105 },
      { name: "d", start: 101, end: 500 },
    ];
    expect(rcuGracePeriod(100, readers)).toEqual({ freeAt: 120, waitedFor: ["b", "c"] });
    expect(rcuGracePeriod(100, [])).toEqual({ freeAt: 100, waitedFor: [] });
    expect(rcuGracePeriod(60, [readers[0]])).toEqual({ freeAt: 60, waitedFor: [] });
    // a reader that began after the unlink may never hold the old object
    expect(rcuReaderMayHold(100, readers[3], 200)).toBe(false);
    expect(rcuReaderMayHold(100, readers[1], 110)).toBe(true);
  });
  it("hazard scan frees exactly the unprotected retired nodes", () => {
    expect(hazardScan([1, 2, 3], [2, null, 9])).toEqual({ freed: [1, 3], kept: [2] });
    expect(hazardScan([1, 2], [])).toEqual({ freed: [1, 2], kept: [] });
  });
  it("cache-line arithmetic", () => {
    expect(packedLines(32, 4)).toBe(2);
    expect(packedLines(16, 4)).toBe(1);
    expect(packedLines(17, 4)).toBe(2);
    expect(countersPerLine(8)).toBe(8);
    expect(paddedBytes(4)).toBe(256);
  });
  it("memory-model litmus facts the lessons rely on", () => {
    const mp = (t: typeof MESSAGE_PASSING, m: "sc" | "tso" | "relaxed") => outcomes(t, m, ["data", "flag"]);
    expect(mp(MESSAGE_PASSING, "relaxed")).toContain("r1=1 r2=0");
    expect(mp(MESSAGE_PASSING, "tso")).not.toContain("r1=1 r2=0");
    expect(mp(MESSAGE_PASSING_RELEASE, "relaxed")).not.toContain("r1=1 r2=0");
    expect(outcomes(STORE_BUFFERING, "tso", ["x", "y"])).toContain("r1=0 r2=0");
    expect(outcomes(STORE_BUFFERING, "sc", ["x", "y"])).not.toContain("r1=0 r2=0");
    expect(outcomes(STORE_BUFFERING_FENCED, "relaxed", ["x", "y"])).not.toContain("r1=0 r2=0");
  });
});

/** Independent answer key for the authored questions. */
const KEY: Record<string, string | string[] | number> = {
  "lf-release-pair": "Load the flag with memory_order_acquire and see the value 1",
  "lf-false-share": "False sharing: the counters sit on the same cache lines, so cores keep invalidating each other",
  "lf-aba": "It succeeds, and head now points at the freed B",
  "lf-rcu-reader": "Readers take no lock and write no shared memory; the writer waits for old readers before freeing",
  "lf-futex-fast": "None: the uncontended path is a user-space atomic operation",
  "lf-lockfree-def": "Whenever threads run, at least one makes progress, even if others are suspended",
  "lf-relaxed-counter": "memory_order_relaxed: atomicity is all that is needed",
  "lf-x86-reorder": "A later load passing an earlier store to a different address",
  "lf-weak-cas": "It may fail spuriously even when the value matched, which suits LL/SC machines",
  "lf-spinlock-lockfree": "No: if the holder is descheduled inside the critical section, no other thread can progress",
  "lf-aba-fixes": ["Pair the pointer with a version counter and CAS both", "Hazard pointers that stop a node being freed while a reader holds it", "Reclaim nodes with RCU or epochs, so a node cannot be reused while a reader may hold it"],
  "lf-false-share-fix": ["Align each counter to its own 64-byte cache line", "Keep per-thread counters and add them up only when someone reads"],
  "lf-rcu-writer": ["Readers may run while a writer updates", "synchronize_rcu() waits for pre-existing readers to finish"],
  "lf-num-cas": 21,
  "lf-num-lines": 2,
  "lf-num-hazard": 3,
  "lf-num-futex": 0,
  "lf-num-per-line": 8,
};
const ENDS: Record<string, [string, string]> = {
  "lf-hazard-order": ["Load the shared pointer into a local", "Clear the hazard slot when done"],
  "lf-rcu-update": ["Allocate and fill in a new copy of the node", "Free the old node"],
  "lf-futex-order": ["The thread's atomic compare-and-swap on the lock word fails", "The sleeper wakes and retries taking the lock"],
};

describe("Gym 11 pool", () => {
  const all: Question[] = [...LOCKFREE_BOSS, ...LOCKFREE_EXTRA];

  it("has six boss questions, 21 cards of four kinds, generators and ten snippets", () => {
    expect(LOCKFREE_BOSS).toHaveLength(6);
    expect(all).toHaveLength(21);
    expect(new Set(all.map(kindOf))).toEqual(new Set(["mcq", "multi", "numeric", "order"]));
    expect(LOCKFREE_GENERATORS.length).toBeGreaterThanOrEqual(6);
    expect(LOCKFREE_BUGSPOT).toHaveLength(7);
    expect(LOCKFREE_FILL).toHaveLength(3);
    expect(LOCKFREE_POOL.authored).toHaveLength(31);
    const ids = LOCKFREE_POOL.authored.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("is well-formed, uses known move types, and reuses no ids from other pools", () => {
    const elsewhere = new Set([
      ...Object.entries(GYM_QUESTIONS).filter(([k]) => k !== LOCKFREE_GYM_ID).flatMap(([, qs]) => qs.map((q) => q.id)),
      ...Object.entries(POOLS).filter(([k]) => k !== LOCKFREE_GYM_ID).flatMap(([, p]) => p.authored.map((q) => q.id)),
    ]);
    for (const q of LOCKFREE_POOL.authored) {
      expect(questionProblems(q), q.id).toEqual([]);
      expect(MOVE_TYPES).toContain(q.move.type);
      expect(q.explain.length, q.id).toBeGreaterThan(40);
      expect(elsewhere.has(q.id), q.id).toBe(false);
    }
  });

  it("matches the independent answer key and grades right and wrong", () => {
    expect(Object.keys(KEY).concat(Object.keys(ENDS)).sort()).toEqual(all.map((q) => q.id).sort());
    for (const q of all) {
      const k = KEY[q.id];
      switch (kindOf(q)) {
        case "multi": {
          const m = q as MultiQ;
          expect(m.answers.map((i) => m.options[i]).sort(), q.id).toEqual([...(k as string[])].sort());
          expect(grade(m, { kind: "multi", choices: m.answers })).toBe(true);
          expect(grade(m, { kind: "multi", choices: m.answers.slice(1) })).toBe(false);
          break;
        }
        case "numeric": {
          const n = q as NumericQ;
          expect(n.answer, q.id).toBe(k);
          expect(grade(n, { kind: "numeric", value: String(k) })).toBe(true);
          expect(grade(n, { kind: "numeric", value: String((k as number) + 7) })).toBe(false);
          break;
        }
        case "order": {
          const o = q as OrderQ;
          expect([o.steps[0], o.steps[o.steps.length - 1]], q.id).toEqual(ENDS[q.id]);
          break;
        }
        default: {
          const m = q as McqQ;
          expect(m.options[m.answer], q.id).toBe(k);
          expect(grade(m, { kind: "mcq", choice: m.answer })).toBe(true);
          expect(grade(m, { kind: "mcq", choice: (m.answer + 1) % m.options.length })).toBe(false);
        }
      }
    }
  });

  it("spreads the keyed MCQ answers over all four positions", () => {
    const slots = new Set(all.filter((q) => kindOf(q) === "mcq").map((q) => (q as McqQ).answer));
    expect(slots.size).toBe(4);
  });
});

describe("Gym 11 generators", () => {
  const seeds = Array.from({ length: 80 }, (_, i) => i * 7919 + 3);
  const gen = (id: string) => LOCKFREE_GENERATORS.find((g) => g.id === id)!;

  it("are deterministic, well-formed and named gen-lf-*", () => {
    for (const g of LOCKFREE_GENERATORS) {
      expect(g.id).toMatch(/^gen-lf-/);
      for (const s of seeds) {
        const a = g.make(s);
        expect(a).toEqual(g.make(s));
        expect(a.id).toBe(`${g.id}#${s}`);
        expect(questionProblems(a), `${g.id}#${s}`).toEqual([]);
        expect(a.explain.length).toBeGreaterThan(40);
      }
    }
    expect(new Set(LOCKFREE_GENERATORS.map((g) => g.id)).size).toBe(LOCKFREE_GENERATORS.length);
  });

  it("CAS problems are n(n+1)/2", () => {
    for (const s of seeds) {
      const q = gen("gen-lf-cas-attempts").make(s) as NumericQ;
      const n = Number(q.prompt.match(/^(\d+) threads/)![1]);
      expect(q.answer).toBe((n * (n + 1)) / 2);
    }
  });

  it("RCU problems: the latest end among readers that were inside at the unlink, else the unlink time", () => {
    for (const s of seeds) {
      const q = gen("gen-lf-rcu-grace").make(s) as NumericQ;
      const t = Number(q.prompt.match(/unlinks an object at t=(\d+)/)![1]);
      const rs = [...q.prompt.matchAll(/R\d (-?\d+)-(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
      expect(rs).toHaveLength(5);
      let want = t;
      for (const [a, b] of rs) if (a <= t && b > t) want = Math.max(want, b);
      expect(q.answer).toBe(want);
      expect(want).toBeGreaterThan(t);
    }
  });

  it("hazard problems free the retired nodes no slot holds", () => {
    for (const s of seeds) {
      const q = gen("gen-lf-hazard").make(s) as NumericQ;
      const retired = q.prompt.match(/addresses ([\d, ]+)\. The hazard/)![1].split(", ").map(Number);
      const slots = [...q.prompt.matchAll(/T\d: (empty|\d+)/g)].map((m) => (m[1] === "empty" ? -1 : Number(m[1])));
      expect(slots).toHaveLength(4);
      expect(q.answer).toBe(retired.filter((a) => !slots.includes(a)).length);
    }
  });

  it("false-sharing problems: same 64-byte line means every write misses", () => {
    const seen = new Set<number>();
    for (const s of seeds) {
      const q = gen("gen-lf-false-share").make(s) as NumericQ;
      const m = q.prompt.match(/, (\d+) writes each\. The counters are at byte addresses (\d+) and (\d+)/)!;
      const [rounds, a, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
      const same = Math.floor(a / 64) === Math.floor(b / 64);
      expect(q.answer).toBe(same ? 2 * rounds : 2);
      expect(q.answer).toBe(coherenceMisses(alternatingWrites(a, b, rounds)));
      seen.add(same ? 1 : 0);
    }
    expect(seen.size).toBe(2);
  });

  it("futex problems: n waits plus n wakes (the last holder's unlock still sees state 2)", () => {
    for (const s of seeds) {
      const q = gen("gen-lf-futex-calls").make(s) as NumericQ;
      const n = q.prompt.match(/^Threads ([A-D, ]+) call/)![1].split(", ").length;
      expect(q.answer).toBe(n - 1 + n);
    }
  });

  it("litmus problems agree with exhaustive enumeration and cover both answers", () => {
    const seenAnswers = new Set<string>();
    for (const s of seeds) {
      const q = gen("gen-lf-litmus").make(s) as McqQ;
      const model = q.prompt.includes("sequentially consistent") ? "sc" : q.prompt.includes("x86") ? "tso" : "relaxed";
      const mp = q.prompt.includes("flag");
      const fixed = q.prompt.includes("release-stores") || q.prompt.includes("full fence");
      const threads = mp ? (fixed ? MESSAGE_PASSING_RELEASE : MESSAGE_PASSING) : fixed ? STORE_BUFFERING_FENCED : STORE_BUFFERING;
      const out = outcomes(threads, model, mp ? ["data", "flag"] : ["x", "y"]);
      const target = mp ? "r1=1 r2=0" : "r1=0 r2=0";
      expect(q.options[q.answer]).toBe(out.includes(target) ? "Possible" : "Impossible");
      seenAnswers.add(q.options[q.answer]);
    }
    expect(seenAnswers.size).toBe(2);
  });
});

describe("Gym 11 lessons", () => {
  it("are five, have text, closed code spans, valid checks and unique ids", () => {
    expect(LOCKFREE_LESSONS).toHaveLength(LOCKFREE_TOPICS.length);
    const existing = new Set(LESSONS.filter((l) => l.gym !== LOCKFREE_GYM_ID).flatMap((l) => [l.id, l.check.id]));
    for (const l of LOCKFREE_LESSONS) {
      expect(l.gym).toBe(LOCKFREE_GYM_ID);
      expect(existing.has(l.id), l.id).toBe(false);
      expect(existing.has(l.check.id), l.check.id).toBe(false);
      expect(l.pages.length).toBeGreaterThanOrEqual(2);
      for (const p of l.pages) {
        expect(p.heading.trim()).not.toBe("");
        for (const t of p.body) expect(t.split("`").length % 2).toBe(1);
      }
      expect(questionProblems(l.check), l.id).toEqual([]);
    }
    expect(LOCKFREE_LESSONS.map((l) => l.id)).toEqual(["lf-order", "lf-cache", "lf-cas", "lf-rcu", "lf-futex"]);
  });

  it("have hand-checked quick-check answers", () => {
    const n = (id: string) => (LOCKFREE_LESSONS.find((l) => l.id === id)!.check as NumericQ).answer;
    expect(n("lf-order")).toBe(1); // 4 outcomes relaxed minus 3 with release
    expect(n("lf-cache")).toBe(100);
    expect(n("lf-cas")).toBe(10);
    expect(n("lf-rcu")).toBe(180);
    expect(n("lf-futex")).toBe(5); // 2 waits + 3 wakes
  });
});

/* ---- code snippets proven by execution ---- */

const lockAll = (m: string, body: Op[]): Op[] => [{ op: "lock", m }, ...body, { op: "unlock", m }];
const withMain = (workers: Op[][], check: Op): Program => ({
  threads: [
    ...workers.map((code, i) => ({ name: `T${i + 1}`, code: [...code, { op: "post", s: "done" } as Op] })),
    { name: "main", code: [...workers.map(() => ({ op: "wait", s: "done" }) as Op), check] },
  ],
});

describe("Gym 11 code snippets", () => {
  const models: Record<string, () => { buggy: Program; fixed: Program }> = {
    "lfbs-lazy-init": () => {
      const init: Op[] = [{ op: "inc", v: "inits", k: 1 }, { op: "assert", a: "inits", cmp: "<=", b: 1, msg: "initialised twice" }, { op: "set", v: "inst", to: 1 }];
      const buggy: Op[] = [{ op: "load", reg: "r", v: "inst" }, { op: "if", a: "r", cmp: "!=", b: 0, to: "end" }, ...init, { op: "label", name: "end" }];
      // fixed: the whole check-and-init is under the mutex (jump target is the unlock)
      const fixedCode: Op[] = [{ op: "lock", m: "m" }, { op: "load", reg: "r", v: "inst" }, { op: "if", a: "r", cmp: "!=", b: 0, to: "end" }, ...init, { op: "label", name: "end" }, { op: "unlock", m: "m" }];
      return { buggy: { threads: [{ name: "A", code: buggy }, { name: "B", code: buggy }] }, fixed: { threads: [{ name: "A", code: fixedCode }, { name: "B", code: fixedCode }] } };
    },
    "lfbs-spin-tas": () => {
      const cs: Op[] = [{ op: "inc", v: "in", k: 1 }, { op: "assert", a: "in", cmp: "==", b: 1, msg: "two threads in the critical section" }, { op: "inc", v: "in", k: -1 }];
      const spin: Op[] = [
        { op: "label", name: "top" },
        { op: "load", reg: "r", v: "locked" },
        { op: "if", a: "r", cmp: "!=", b: 0, to: "top" },
        { op: "set", v: "locked", to: 1 },
        ...cs,
        { op: "set", v: "locked", to: 0 },
      ];
      const fixed: Op[] = lockAll("m", cs); // an atomic exchange behaves like taking a mutex here
      return { buggy: { threads: [{ name: "A", code: spin }, { name: "B", code: spin }] }, fixed: { threads: [{ name: "A", code: fixed }, { name: "B", code: fixed }] } };
    },
    "lfbs-atomic-rmw": () => {
      const split: Op[] = [{ op: "load", reg: "v", v: "hits" }, { op: "add", reg: "v", k: 1 }, { op: "store", v: "hits", reg: "v" }];
      const check: Op = { op: "assert", a: "hits", cmp: "==", b: 2, msg: "lost update: hits is not 2" };
      return { buggy: withMain([split, split], check), fixed: withMain([[{ op: "inc", v: "hits", k: 1 }], [{ op: "inc", v: "hits", k: 1 }]], check) };
    },
    // the reader finds the old object only if it loaded the pointer before the writer's unlink
    "lfbs-rcu-free": () => {
      const reader: Op[] = [
        { op: "load", reg: "p", v: "ptr" },
        { op: "if", a: "p", cmp: "!=", b: 1, to: "end" },
        { op: "assert", a: "freed", cmp: "==", b: 0, msg: "used a freed object" },
        { op: "label", name: "end" },
        { op: "post", s: "quiet" },
      ];
      const writer = (wait: boolean): Op[] => [{ op: "set", v: "ptr", to: 2 }, ...(wait ? [{ op: "wait", s: "quiet" } as Op] : []), { op: "set", v: "freed", to: 1 }];
      const mk = (wait: boolean): Program => ({ vars: { ptr: 1 }, threads: [{ name: "R", code: reader }, { name: "W", code: writer(wait) }] });
      return { buggy: mk(false), fixed: mk(true) };
    },
  };

  for (const [id, build] of Object.entries(models)) {
    it(`${id}: the buggy version fails and the fix is safe in every interleaving`, () => {
      const { buggy, fixed } = build();
      const b = explore(buggy);
      expect(b.failure ?? b.deadlock, "buggy version should break").toBeTruthy();
      const f = explore(fixed);
      expect(isSafe(f), JSON.stringify(f.failure ?? f.deadlock)).toBe(true);
    });
  }

  it("lfbs-relaxed-publish: a relaxed flag store can show the flag without the data; release cannot", () => {
    expect(outcomes(MESSAGE_PASSING, "relaxed", ["data", "flag"])).toContain("r1=1 r2=0");
    expect(outcomes(MESSAGE_PASSING_RELEASE, "relaxed", ["data", "flag"])).not.toContain("r1=1 r2=0");
    expect(outcomes(MESSAGE_PASSING_RELEASE, "relaxed", ["data", "flag"])).toContain("r1=1 r2=1");
  });

  it("lffill-release-store: the keyed option is release; the others leave the reordering open", () => {
    const q = LOCKFREE_FILL.find((f) => f.id === "lffill-release-store")!;
    expect(q.blanks[0].options[q.blanks[0].answer]).toMatch(/memory_order_release/);
    expect(q.blanks[0].options.filter((o) => /release/.test(o))).toHaveLength(1);
  });

  it("lfbs-dekker-fence: store-then-load of the other flag lets both read 0 on x86; a full fence does not", () => {
    expect(outcomes(STORE_BUFFERING, "tso", ["x", "y"])).toContain("r1=0 r2=0");
    expect(outcomes(STORE_BUFFERING, "sc", ["x", "y"])).not.toContain("r1=0 r2=0");
    for (const m of ["tso", "relaxed"] as const) expect(outcomes(STORE_BUFFERING_FENCED, m, ["x", "y"])).not.toContain("r1=0 r2=0");
  });

  it("lfbs-aba-pop: without a tag the stale CAS succeeds onto a freed node; a tag stops it", () => {
    const bad = abaScenario(false);
    expect(bad.casSucceeded).toBe(true);
    expect(bad.corrupt).toBe(true);
    const good = abaScenario(true);
    expect(good.casSucceeded).toBe(false);
    expect(good.corrupt).toBe(false);
  });

  it("lffill-hazard-protect: only publish-then-revalidate is safe; every other combination can free an object in use", () => {
    // blank 1: publish p / clear the slot / a fence (publishes nothing); blank 2: retry on null / source changed / own slot changed
    const build = (b1: number, b2: number): Program => {
      const reader: Op[] = [
        { op: "label", name: "top" },
        { op: "load", reg: "p", v: "ptr" },
        ...(b1 === 0 ? [{ op: "set", v: "hp", to: "p" } as Op] : b1 === 1 ? [{ op: "set", v: "hp", to: 0 } as Op] : []),
        ...(b2 === 1 ? ([{ op: "load", reg: "q", v: "ptr" }, { op: "if", a: "q", cmp: "!=", b: "p", to: "top" }] as Op[]) : b2 === 0 ? [{ op: "if", a: "p", cmp: "==", b: 0, to: "top" } as Op] : []),
        { op: "if", a: "p", cmp: "==", b: 0, to: "end" },
        { op: "assert", a: "freed", cmp: "==", b: 0, msg: "used a freed node" },
        { op: "label", name: "end" },
      ];
      const writer: Op[] = [{ op: "set", v: "ptr", to: 0 }, { op: "load", reg: "h", v: "hp" }, { op: "if", a: "h", cmp: "==", b: 1, to: "skip" }, { op: "set", v: "freed", to: 1 }, { op: "label", name: "skip" }];
      return { vars: { ptr: 1 }, threads: [{ name: "R", code: reader }, { name: "W", code: writer }] };
    };
    const q = LOCKFREE_FILL.find((f) => f.id === "lffill-hazard-protect")!;
    expect(q.blanks.map((b) => b.answer)).toEqual([0, 1]);
    for (let b1 = 0; b1 < 3; b1++)
      for (let b2 = 0; b2 < 3; b2++) {
        const r = explore(build(b1, b2));
        if (b1 === 0 && b2 === 1) expect(isSafe(r), "keyed combination").toBe(true);
        else expect(r.failure, `combo ${b1}${b2}`).toBeTruthy();
      }
  });

  it("lffill-recheck-lock: re-checking under the lock is safe; no check double-initialises; the inverted check never initialises", () => {
    const build = (choice: number): Program => {
      const t: Op[] = [
        { op: "load", reg: "r", v: "inst" },
        { op: "if", a: "r", cmp: "!=", b: 0, to: "end" },
        { op: "lock", m: "m" },
        { op: "load", reg: "r2", v: "inst" },
        ...(choice === 0 ? [{ op: "if", a: "r2", cmp: "!=", b: 0, to: "unl" } as Op] : choice === 1 ? [{ op: "if", a: "r2", cmp: "==", b: 0, to: "unl" } as Op] : []),
        { op: "inc", v: "inits", k: 1 },
        { op: "assert", a: "inits", cmp: "<=", b: 1, msg: "built twice" },
        { op: "set", v: "inst", to: 1 },
        { op: "label", name: "unl" },
        { op: "unlock", m: "m" },
        { op: "label", name: "end" },
        { op: "assert", a: "inst", cmp: "==", b: 1, msg: "returned an uninitialised object" },
      ];
      return { threads: [{ name: "A", code: t }, { name: "B", code: t }] };
    };
    const q = LOCKFREE_FILL.find((f) => f.id === "lffill-recheck-lock")!;
    expect(q.blanks[0].answer).toBe(0);
    expect(isSafe(explore(build(0)))).toBe(true);
    expect(explore(build(1)).failure).toBeTruthy();
    expect(explore(build(2)).failure).toBeTruthy();
  });

  it("every bug-spot key points at the intended source line", () => {
    const text = (id: string) => {
      const q = LOCKFREE_BUGSPOT.find((b) => b.id === id)!;
      return q.answer.map((i) => q.lines[i].trim());
    };
    expect(text("lfbs-lazy-init")).toEqual(["if (inst == NULL) {", "inst = load_config();"]);
    expect(text("lfbs-spin-tas")).toEqual(["while (locked != 0) { }", "locked = 1;"]);
    expect(text("lfbs-atomic-rmw")).toEqual(["int v = hits.load();", "hits.store(v + 1);"]);
    expect(text("lfbs-relaxed-publish")).toEqual(["ready.store(1, std::memory_order_relaxed);"]);
    expect(text("lfbs-dekker-fence")).toEqual(["want0.store(1, std::memory_order_release);", "if (want1.load(std::memory_order_acquire) == 0) {"]);
    expect(text("lfbs-aba-pop")).toEqual(["Node *next = old->next;", "if (CAS(&s->head, old, next))"]);
    expect(text("lfbs-rcu-free")).toEqual(["kfree(old);"]);
  });
});
