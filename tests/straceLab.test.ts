import { describe, expect, it } from "vitest";
import { DIAG_IDS, diagnose, findings, formatCall, gradeStrace, makeQuestion, makeTrace } from "@/game/sim/straceLab";

describe("strace traces", () => {
  it("every kind is diagnosed as exactly itself, for many seeds", () => {
    for (const kind of DIAG_IDS) {
      for (let seed = 1; seed <= 40; seed++) {
        const t = makeTrace(kind, seed);
        expect(findings(t.calls).map((f) => f.id), `${kind}/${seed}`).toEqual([kind]);
      }
    }
  });
  it("there are ten kinds and they are all different", () => {
    expect(new Set(DIAG_IDS).size).toBe(10);
  });
  it("the benign ld.so.preload ENOENT alone is not a diagnosis", () => {
    const t = makeTrace("enoent", 1);
    const healthy = t.calls.slice(0, 10).concat([{ name: "exit_group", args: "0", ret: "?", dur: 0 }]);
    expect(healthy.some((c) => c.errno === "ENOENT")).toBe(true);
    expect(diagnose(healthy)).toBeNull();
  });
  it("a futex wait that returned is not a hang", () => {
    const t = makeTrace("lockwait", 3);
    const calls = t.calls.map((c) => (c.ret === null ? { ...c, ret: "0", dur: 0.0001 } : c));
    expect(findings(calls).map((f) => f.id)).not.toContain("lockwait");
  });
  it("an epoll_wait with a finite timeout is not 'idle forever'", () => {
    const t = makeTrace("idle", 2);
    const calls = t.calls.map((c) => (c.name === "epoll_wait" ? { ...c, args: "4, [], 128, 1000", ret: "0", dur: 1 } : c));
    expect(findings(calls).map((f) => f.id)).not.toContain("idle");
  });
  it("EAGAIN spinning is excused when the program polls between reads", () => {
    const t = makeTrace("spin", 4);
    const calls = [...t.calls, { name: "epoll_wait", args: "4, [], 8, -1", ret: "1", dur: 0.2 }];
    expect(findings(calls).map((f) => f.id)).not.toContain("spin");
  });
  it("fsync only matters when it dominates the time", () => {
    const t = makeTrace("fsync", 5);
    const calls = t.calls.map((c) => (c.name === "fsync" ? { ...c, dur: 0.00002 } : c));
    expect(findings(calls)).toEqual([]);
  });
  it("evidence lines point at the telling call", () => {
    expect(makeTrace("emfile", 1).calls[diagnose(makeTrace("emfile", 1).calls)!.line]!.errno).toBe("EMFILE");
    expect(makeTrace("refused", 1).calls[diagnose(makeTrace("refused", 1).calls)!.line]!.name).toBe("connect");
  });
  it("is deterministic and varies with the seed", () => {
    expect(makeTrace("enoent", 9)).toEqual(makeTrace("enoent", 9));
    const texts = new Set([1, 2, 3, 4, 5, 6].map((s) => makeTrace("refused", s).calls.map(formatCall).join("\n")));
    expect(texts.size).toBeGreaterThan(2);
  });
  it("formats like strace -T", () => {
    const t = makeTrace("emfile", 1);
    const lines = t.calls.map(formatCall);
    expect(lines.some((l) => /= -1 EMFILE \(Too many open files\) <0\.\d{6}>$/.test(l))).toBe(true);
    expect(lines.some((l) => l.startsWith("/* 1017 similar openat"))).toBe(true);
    expect(formatCall(makeTrace("lockwait", 1).calls.at(-1)!)).toMatch(/^futex\(0x[0-9a-f]+, FUTEX_WAIT_PRIVATE, 2, NULL$/);
  });
});

describe("questions", () => {
  it("offer four distinct options containing the answer, graded by code", () => {
    for (const kind of DIAG_IDS) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = makeQuestion(kind, seed);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(kind);
        expect(gradeStrace(q, kind)).toBe(true);
        expect(gradeStrace(q, q.options.find((o) => o !== kind)!)).toBe(false);
      }
    }
  });
});
