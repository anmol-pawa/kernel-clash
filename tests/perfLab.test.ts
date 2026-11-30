import { describe, expect, it } from "vitest";
import { PERF_IDS, formatIostat, formatPerf, formatThreads, formatTop, formatVmstat, gradePerf, makePerfQuestion, makeSnapshot, perfDiagnose, perfFindings } from "@/game/sim/perfLab";

describe("perf snapshots", () => {
  it("every scenario is classified as exactly itself, for many seeds", () => {
    for (const kind of PERF_IDS) {
      for (let seed = 1; seed <= 60; seed++) {
        const s = makeSnapshot(kind, seed);
        expect(perfFindings(s).map((f) => f.id), `${kind}/${seed}`).toEqual([kind]);
      }
    }
  });
  it("there are ten different scenarios", () => {
    expect(new Set(PERF_IDS).size).toBe(10);
  });
  it("CPU columns always sum to 100 and are never negative", () => {
    for (const kind of PERF_IDS) {
      for (let seed = 1; seed <= 30; seed++) {
        for (const v of makeSnapshot(kind, seed).vm) {
          expect(v.us + v.sy + v.id + v.wa + v.st).toBe(100);
          expect(Math.min(v.us, v.sy, v.id, v.wa, v.st, v.r, v.free)).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
  it("the disk queue follows Little's law: aqu-sz = IOPS x await", () => {
    for (const kind of PERF_IDS) {
      const d = makeSnapshot(kind, 4).disk;
      expect(d.aqu).toBeCloseTo(((d.rs + d.ws) * d.await) / 1000, 1);
    }
  });
  it("is deterministic and varies with the seed", () => {
    expect(makeSnapshot("disk", 5)).toEqual(makeSnapshot("disk", 5));
    expect(new Set([1, 2, 3, 4, 5, 6].map((x) => formatVmstat(makeSnapshot("cpu", x)).join("\n"))).size).toBeGreaterThan(3);
  });
});

describe("negative cases: look-alikes are not misdiagnosed", () => {
  it("low free memory with swap traffic is swapping; without it, only a full cache", () => {
    const c = makeSnapshot("cache", 2);
    expect(perfDiagnose(c)?.id).toBe("cache");
    const swapping = { ...c, vm: c.vm.map((v) => ({ ...v, si: 4000, so: 4000 })) };
    expect(perfFindings(swapping).map((f) => f.id)).not.toContain("cache");
  });
  it("high wa on an unsaturated device is not 'disk-bound'", () => {
    const d = makeSnapshot("disk", 3);
    const calm = { ...d, disk: { ...d.disk, util: 30 } };
    expect(perfFindings(calm).map((f) => f.id)).not.toContain("disk");
  });
  it("a long run queue on an idle CPU is not an overload", () => {
    const q = makeSnapshot("runq", 3);
    const idle = { ...q, vm: q.vm.map((v) => ({ ...v, us: 10, sy: 5, id: 85 })) };
    expect(perfFindings(idle).map((f) => f.id)).not.toContain("runq");
  });
  it("a lot of context switches without futex symbols is not lock contention", () => {
    const l = makeSnapshot("lock", 3);
    const other = { ...l, perf: [{ pct: 50, kernel: false, sym: "app::work" }] };
    expect(perfFindings(other).map((f) => f.id)).not.toContain("lock");
  });
  it("one hot thread on a mostly idle box needs more than 'idle'", () => {
    const o = makeSnapshot("onethread", 3);
    expect(perfFindings(o).map((f) => f.id)).not.toContain("idle");
    const flat = { ...o, threads: o.threads.map((t) => ({ ...t, cpu: 5 })) };
    expect(perfFindings(flat).map((f) => f.id)).not.toContain("onethread");
  });
  it("high st is steal even though us is only about half", () => {
    const s = makeSnapshot("steal", 4);
    expect(perfDiagnose(s)?.id).toBe("steal");
    expect(perfFindings({ ...s, vm: s.vm.map((v) => ({ ...v, st: 0, id: v.id + v.st })) }).map((f) => f.id)).not.toContain("steal");
  });
  it("the kernel scenario needs sy above us", () => {
    const k = makeSnapshot("kernel", 5);
    const swapped = { ...k, vm: k.vm.map((v) => ({ ...v, sy: 20, us: 60, id: 20 })) };
    expect(perfFindings(swapped).map((f) => f.id)).not.toContain("kernel");
  });
});

describe("printing", () => {
  it("prints vmstat with a header and four samples that match the data", () => {
    const s = makeSnapshot("disk", 1);
    const lines = formatVmstat(s);
    expect(lines).toHaveLength(6);
    expect(lines[2]!.trim().split(/\s+/)).toHaveLength(17);
    expect(Number(lines[2]!.trim().split(/\s+/)[16])).toBe(s.vm[0]!.st);
    expect(Number(lines[2]!.trim().split(/\s+/)[15])).toBe(s.vm[0]!.wa);
  });
  it("the other tools print something sensible", () => {
    const s = makeSnapshot("swap", 1);
    expect(formatTop(s)[0]).toMatch(/load average: \d+\.\d\d, \d+\.\d\d, \d+\.\d\d$/);
    expect(formatTop(s)[1]).toMatch(/^%Cpu\(s\): /);
    expect(formatIostat(s)[1]).toMatch(/^dm-1 /);
    expect(formatThreads(s)[1]).toContain("kswapd0");
    expect(formatPerf(s)[0]).toMatch(/%  \[k\] shrink_inactive_list/);
  });
});

describe("questions", () => {
  it("offer four distinct options containing the answer, graded by code", () => {
    for (const kind of PERF_IDS) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = makePerfQuestion(kind, seed);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(kind);
        expect(gradePerf(q, kind)).toBe(true);
        expect(gradePerf(q, q.options.find((o) => o !== kind)!)).toBe(false);
        expect(q.evidence.length).toBeGreaterThan(5);
      }
    }
  });
});
