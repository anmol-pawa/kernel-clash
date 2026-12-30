import { describe, expect, it } from "vitest";
import { TOPIC_OF, INTERVIEW_QUESTIONS } from "@/content/interviewTopics";
import { POOLS } from "@/content/pools";
import { PROGRAM_QUESTIONS } from "@/content/programQuestions";
import { answerText, grade, questionProblems, type McqQ, type NumericQ } from "@/game/engine/question";
import { deliveries, fileBytes, maxFrames, offsetsAfter, sectionOf } from "@/game/sim/program";

const find = (id: string) => PROGRAM_QUESTIONS.find((q) => q.id === id)!;
const key = (id: string) => answerText(find(id));

describe("process image model", () => {
  it("places C objects in their sections", () => {
    expect(sectionOf({ kind: "function" })).toBe("text");
    expect(sectionOf({ kind: "constant" })).toBe("rodata");
    expect(sectionOf({ kind: "static", init: true })).toBe("data");
    expect(sectionOf({ kind: "static", init: false })).toBe("bss");
    expect(sectionOf({ kind: "local" })).toBe("stack");
    expect(sectionOf({ kind: "malloc" })).toBe("heap");
    expect([fileBytes(64, true), fileBytes(64, false)]).toEqual([64, 0]);
    expect(maxFrames(8 << 20, 4096)).toBe(2048);
  });

  it("shares offsets through dup and fork, not through a second open", () => {
    const at = offsetsAfter([{ op: "open", fd: "a" }, { op: "dup", from: "a", fd: "b" }, { op: "open", fd: "c" }, { op: "read", fd: "b", bytes: 7 }]);
    expect(at).toEqual({ a: 7, b: 7, c: 0 });
    expect(() => offsetsAfter([{ op: "read", fd: "x", bytes: 1 }])).toThrow();
  });

  it("merges standard signals and queues real-time ones", () => {
    expect([deliveries(0, false), deliveries(5, false), deliveries(5, true)]).toEqual([0, 1, 5]);
  });
});

describe("process image questions", () => {
  it("are well-formed and in the interview pool with a topic", () => {
    const pool = new Set(POOLS.interview.authored.map((q) => q.id));
    const bank = new Set(INTERVIEW_QUESTIONS.map((q) => q.id));
    for (const q of PROGRAM_QUESTIONS) {
      expect(questionProblems(q), q.id).toEqual([]);
      expect(pool.has(q.id) && bank.has(q.id), q.id).toBe(true);
      expect(TOPIC_OF[q.id], q.id).toBeTruthy();
    }
  });

  it("key the right answers", () => {
    const numbers = { "pg-exe-size": 4, "pg-recursion": 2048, "pg-fork-offset": 100, "pg-sigchld": 1, "pg-sigrt": 3 };
    for (const [id, n] of Object.entries(numbers)) {
      const q = find(id) as NumericQ;
      expect(q.answer, id).toBe(n);
      expect(grade(q, { kind: "numeric", value: String(n) }), id).toBe(true);
      expect(grade(q, { kind: "numeric", value: String(n + 7) }), id).toBe(false);
    }
    const picks = { "pg-bss": ".bss", "pg-guard": "guard region", "pg-shared-lib": "private on the first write", "pg-lazy-bind": "stores it in the GOT", "pg-dup-open": "b at 10, c at 0", "pg-vdso": "vDSO", "pg-herd": "EPOLLEXCLUSIVE", "pg-shootdown": "TLB" };
    for (const [id, text] of Object.entries(picks)) {
      expect(key(id), id).toContain(text);
      const q = find(id) as McqQ;
      expect(grade(q, { kind: "mcq", choice: (q.answer + 1) % q.options.length }), id).toBe(false);
    }
    expect(Object.keys(numbers).length + Object.keys(picks).length).toBe(PROGRAM_QUESTIONS.length);
  });
});
