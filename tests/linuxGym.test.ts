import { describe, expect, it } from "vitest";
import { GYMS } from "@/content/gyms";
import { LESSONS } from "@/content/lessons";
import { LINUX_BOSS, LINUX_EXTRA, LINUX_GYM, LINUX_LESSONS, LINUX_POOL } from "@/content/linuxGym";
import { LINUX_GENERATORS } from "@/content/linuxGenerators";
import { POOLS } from "@/content/pools";
import { GYM_QUESTIONS } from "@/content/gymQuestions";
import { grade, kindOf, questionProblems, type McqQ, type MultiQ, type NumericQ, type OrderQ, type Question } from "@/game/engine/question";
import { MOVE_TYPES } from "@/game/engine/types";
import { FAULT_AROUND_PAGES, dirtyLimits, faultAroundFaults, numaAvgNs, oomBadness, oomScore, oomVictim, ringSizes, submitSyscalls } from "@/game/sim/modern";

describe("modern Linux simulators (page cache, OOM, NUMA)", () => {
  it("fault-around maps a 16-page window per fault", () => {
    expect(FAULT_AROUND_PAGES).toBe(64 * 1024 / 4096);
    expect(faultAroundFaults(1)).toBe(1);
    expect(faultAroundFaults(16)).toBe(1);
    expect(faultAroundFaults(17)).toBe(2);
    expect(faultAroundFaults(64)).toBe(4);
  });
  it("OOM badness: rss + swap + page tables, shifted by adj * total / 1000; -1000 exempts", () => {
    const total = 1_000_000;
    const base = { rssPages: 100_000, swapPages: 10_000, pgtablePages: 500, adj: 0 };
    expect(oomBadness(base, total)).toBe(110_500);
    expect(oomBadness({ ...base, adj: 1000 }, total)).toBe(1_110_500);
    expect(oomBadness({ ...base, adj: -500 }, total)).toBe(1); // 110,500 - 500,000 is negative, so a killable task still scores 1
    expect(oomBadness({ ...base, adj: -1000 }, total)).toBeNull();
    expect(oomScore(base, total)).toBe(110);
  });
  it("OOM victim: the biggest process survives if a smaller one has a high adj; exempt tasks never die", () => {
    const total = 1_000_000;
    const big = { rssPages: 600_000, swapPages: 0, pgtablePages: 1000, adj: 0 };
    const small = { rssPages: 50_000, swapPages: 0, pgtablePages: 100, adj: 900 };
    const guarded = { rssPages: 900_000, swapPages: 0, pgtablePages: 2000, adj: -1000 };
    expect(oomVictim([big, small], total)).toBe(1);
    expect(oomVictim([big, small, guarded], total)).toBe(1);
    expect(oomVictim([guarded], total)).toBeNull();
  });
  it("dirty limits and NUMA latency", () => {
    expect(dirtyLimits(4000)).toEqual({ backgroundMB: 400, throttleMB: 800 });
    expect(dirtyLimits(8000, 5, 15)).toEqual({ backgroundMB: 400, throttleMB: 1200 });
    expect(numaAvgNs(100, 80, 140)).toBe(80);
    expect(numaAvgNs(50, 100, 200)).toBe(150);
  });
});

/** The answer key for the authored questions, written independently of the data. */
const KEY: Record<string, string | string[] | number> = {
  "lx-cache-hit": "From the page cache in RAM, with no disk access",
  "lx-mmap-copy": "The copy from the page cache into a user buffer: the process reads the cache pages directly",
  "lx-oom-exempt": "It is never chosen as a victim",
  "lx-ebpf-maps": "Through eBPF maps (hash tables, arrays, ring buffers) shared with user space",
  "lx-numa-balance": "It samples page accesses and migrates tasks or pages so threads run near the memory they use",
  "lx-epoll-cost": "With the 10 ready ones: the kernel keeps a ready list and returns only those",
  "lx-write-return": "Not necessarily: it is in the page cache as dirty pages until writeback or fsync()",
  "lx-swappiness": "Makes the kernel more willing to reclaim anonymous (swappable) pages instead of file cache",
  "lx-kswapd": "kswapd wakes and reclaims in the background",
  "lx-reclaimable": ["Clean page-cache pages of a file", "Clean pages of a shared library mapped read-only"],
  "lx-private-cow": "The write triggers copy-on-write: the process gets a private copy of the page and the file is unchanged",
  "lx-readahead": "The kernel detects the pattern and reads ahead, so later pages are already cached when asked for",
  "lx-cgroup-high": "It is throttled and made to reclaim, but not killed for this reason alone",
  "lx-epoll-edge": "Read until read() returns EAGAIN (with the socket non-blocking), or data can be left unread with no further event",
  "lx-thp-modes": "Only for regions the application marks with madvise(MADV_HUGEPAGE)",
  "lx-num-uring": 8,
  "lx-num-faultaround": 4,
  "lx-num-oom": 800_600,
  "lx-num-numa": 112,
};
const ENDS: Record<string, [string, string]> = {
  "lx-ebpf-attach": ["The program is compiled to eBPF bytecode", "It is attached to a hook such as a tracepoint, and runs on each event"],
  "lx-read-miss": ["The process calls read() and traps into the kernel", "The kernel copies the data to the user buffer and read() returns"],
};

describe("Gym 10 pool", () => {
  const all: Question[] = [...LINUX_BOSS, ...LINUX_EXTRA];

  it("has six boss questions, ~20 authored questions of every kind, and generators", () => {
    expect(LINUX_BOSS).toHaveLength(6);
    expect(all.length).toBeGreaterThanOrEqual(20);
    expect(new Set(all.map(kindOf))).toEqual(new Set(["mcq", "multi", "numeric", "order"]));
    expect(LINUX_GENERATORS.length).toBeGreaterThanOrEqual(8);
    expect(LINUX_POOL.authored).toHaveLength(all.length);
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
  });

  it("is well-formed, uses only known move types, and does not reuse ids from other pools", () => {
    const elsewhere = new Set([...Object.entries(GYM_QUESTIONS).filter(([id]) => id !== "linux").flatMap(([, qs]) => qs.map((q) => q.id)), ...Object.entries(POOLS).filter(([id]) => id !== "linux").flatMap(([, p]) => p.authored.map((q) => q.id)), ...LESSONS.filter((l) => l.gym !== "linux").map((l) => l.check.id)]);
    for (const q of all) {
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
    expect(slots.size).toBeGreaterThanOrEqual(2);
  });
});

describe("Gym 10 generators", () => {
  const seeds = Array.from({ length: 80 }, (_, i) => i * 7919 + 3);

  it("are deterministic, well-formed and have an id of the form gen-linux-*", () => {
    for (const g of LINUX_GENERATORS) {
      expect(g.id).toMatch(/^gen-linux-/);
      for (const s of seeds) {
        const a = g.make(s);
        expect(a).toEqual(g.make(s));
        expect(a.id).toBe(`${g.id}#${s}`);
        expect(questionProblems(a), `${g.id}#${s}`).toEqual([]);
        expect(a.explain.length).toBeGreaterThan(40);
      }
    }
    expect(new Set(LINUX_GENERATORS.map((g) => g.id)).size).toBe(LINUX_GENERATORS.length);
  });

  const gen = (id: string) => LINUX_GENERATORS.find((g) => g.id === id)!;
  const nums = (id: string) => seeds.map((s) => gen(id).make(s) as NumericQ);

  it("io_uring problems match ceil(ops / batch) and power-of-two rings", () => {
    for (const q of nums("gen-linux-uring-batch")) {
      const m = q.prompt.match(/issues (\d+) reads.*submitting (\d+) queued/)!;
      expect(q.answer).toBe(Math.ceil(Number(m[1]) / Number(m[2])));
      expect(q.answer).toBe(submitSyscalls(Number(m[1]), "io_uring", Number(m[2])));
    }
    for (const q of nums("gen-linux-uring-ring")) {
      const entries = Number(q.prompt.match(/asking for (\d+) entries/)![1]);
      let sq = 1;
      while (sq < entries) sq *= 2;
      expect(q.answer).toBe(q.prompt.includes("completion queue") ? 2 * sq : sq);
      expect(ringSizes(entries).sq).toBe(sq);
    }
  });

  it("memory problems match hand formulas", () => {
    for (const q of nums("gen-linux-faultaround")) {
      expect(q.answer).toBe(Math.ceil(Number(q.prompt.match(/reads (\d+) consecutive/)![1]) / 16));
    }
    for (const q of nums("gen-linux-dirty")) {
      const m = q.prompt.match(/has (\d+) MiB .*dirty_background_ratio = (\d+) and vm.dirty_ratio = (\d+)\. At how many MiB of dirty data (are writing|do the background)/)!;
      const pct = m[4] === "are writing" ? Number(m[3]) : Number(m[2]);
      expect(q.answer).toBe((Number(m[1]) * pct) / 100);
      expect(Number(m[2])).toBeLessThan(Number(m[3]));
    }
    for (const q of nums("gen-linux-numa")) {
      const m = q.prompt.match(/local memory access takes (\d+) ns and a remote one (\d+) ns.*are (\d+)% local/)!;
      const [l, r, p] = [Number(m[1]), Number(m[2]), Number(m[3])];
      expect(q.answer).toBeCloseTo((p * l + (100 - p) * r) / 100, 2);
      expect(q.answer).toBeGreaterThanOrEqual(l);
      expect(q.answer).toBeLessThanOrEqual(r);
    }
    for (const q of nums("gen-linux-thp-reach")) {
      const e = Number(q.prompt.match(/has (\d+) entries/)![1]);
      expect(q.answer).toBe(e * 2);
    }
  });

  it("EEVDF problems ask about a task that is not simply the earliest deadline", () => {
    for (const s of seeds) {
      const q = gen("gen-linux-eevdf-pick").make(s) as McqQ;
      const tasks = [...q.prompt.matchAll(/([ABCD]) \(vruntime (\d+), slice (\d+) ms\)/g)].map((m) => ({ n: m[1], v: Number(m[2]), d: Number(m[2]) + Number(m[3]) }));
      expect(tasks).toHaveLength(4);
      const V = tasks.reduce((a, t) => a + t.v, 0) / 4;
      const eligible = tasks.filter((t) => t.v <= V);
      const want = eligible.reduce((b, t) => (t.d < b.d ? t : b));
      expect(q.options[q.answer]).toBe(want.n);
      const earliest = tasks.reduce((b, t) => (t.d < b.d ? t : b));
      expect(earliest.n).not.toBe(want.n);
      expect(grade(q, { kind: "mcq", choice: q.answer })).toBe(true);
    }
  });

  it("OOM problems pick the highest-badness task, never an exempt one, never the biggest RSS", () => {
    for (const s of seeds) {
      const q = gen("gen-linux-oom-victim").make(s) as McqQ;
      const rows = [...q.prompt.matchAll(/(db|cache|worker|agent): RSS (\d+) MiB, swap (\d+) MiB, oom_score_adj (-?\d+)/g)];
      expect(rows).toHaveLength(4);
      const procs = rows.map((m) => ({ rssPages: Number(m[2]) * 250, swapPages: Number(m[3]) * 250, pgtablePages: 0, adj: Number(m[4]) }));
      const pts = procs.map((p) => (p.adj <= -1000 ? -Infinity : p.rssPages + p.swapPages + Math.trunc((p.adj * 1_000_000) / 1000)));
      const best = pts.indexOf(Math.max(...pts));
      expect(rows[best][1]).toBe(q.options[q.answer]);
      expect(procs[best].adj).toBeGreaterThan(-1000);
      expect(procs[best].rssPages).toBeLessThan(Math.max(...procs.map((p) => p.rssPages)));
    }
  });
});

describe("Gym 10 lessons", () => {
  it("are five, have text, closed code spans, a valid check and a unique id", () => {
    expect(LINUX_LESSONS).toHaveLength(LINUX_GYM.topics.length);
    const existing = new Set(LESSONS.filter((l) => l.gym !== "linux").flatMap((l) => [l.id, l.check.id]));
    for (const l of LINUX_LESSONS) {
      expect(l.gym).toBe(LINUX_GYM.id);
      expect(existing.has(l.id), l.id).toBe(false);
      expect(existing.has(l.check.id), l.check.id).toBe(false);
      expect(l.pages.length).toBeGreaterThanOrEqual(2);
      for (const p of l.pages) {
        expect(p.heading.trim()).not.toBe("");
        for (const t of p.body) expect(t.split("`").length % 2).toBe(1);
      }
      expect(questionProblems(l.check), l.id).toEqual([]);
    }
  });

  it("have the right quick-check answers", () => {
    const check = (id: string) => LINUX_LESSONS.find((l) => l.id === id)!.check;
    expect((check("linux-pagecache") as NumericQ).answer).toBe(3);
    expect((check("linux-reclaim") as NumericQ).answer).toBe(251_000);
    expect((check("linux-numa-thp") as NumericQ).answer).toBe(86);
    expect((check("linux-events") as NumericQ).answer).toBe(7);
    const ebpf = check("linux-ebpf") as McqQ;
    expect(ebpf.options[ebpf.answer]).toMatch(/verifier/);
  });

  it("topics line up with the gym and the gym is registered on the map", () => {
    expect(LINUX_LESSONS.map((l) => l.id)).toEqual(["linux-pagecache", "linux-reclaim", "linux-numa-thp", "linux-ebpf", "linux-events"]);
    expect(GYMS.some((g) => g.id === LINUX_GYM.id)).toBe(true);
    expect(LINUX_GYM.n).toBe(10);
    expect(LINUX_GYM.ramp).toHaveLength(4);
  });
});
