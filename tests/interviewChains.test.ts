import { describe, expect, it } from "vitest";
import { INTERVIEW_CHAINS } from "@/content/interviewChains";
import { chainResult, chainVerdict, nextQuestion, type ChainStep } from "@/game/engine/chains";
import { grade } from "@/game/engine/question";

/** Hand-keyed, independent of the data: the correct option TEXT must start with these words. */
const KEY: Record<string, string> = {
  "ch-mutex-1": "At most one thread",
  "ch-mutex-2": "They sleep in the kernel",
  "ch-mutex-2s": "It waits",
  "ch-mutex-3": "Lock is an atomic compare-and-swap",
  "ch-mutex-3s": "A single atomic instruction",
  "ch-pagefault-1": "An exception raised",
  "ch-pagefault-2": "A minor fault is fixed without disk I/O",
  "ch-pagefault-2s": "The disk read",
  "ch-pagefault-3": "The write faults on a read-only shared page",
  "ch-pagefault-3s": "It shares pages copy-on-write",
  "ch-thread-1": "Threads of one process share",
  "ch-thread-2": "As a task created by clone()",
  "ch-thread-2s": "Individual threads",
  "ch-thread-3": "Same address space",
  "ch-thread-3s": "The address space",
  "ch-deadlock-1": "Mutual exclusion, hold and wait, no preemption, circular wait",
  "ch-deadlock-2": "Always acquire locks in one global order",
  "ch-deadlock-2s": "Both lock A first, then B",
  "ch-deadlock-3": "Lock them in a fixed order",
  "ch-deadlock-3s": "Lowest id first",
};

const allQs = INTERVIEW_CHAINS.flatMap((c) => c.links.flatMap((l) => [l.q, ...(l.soft ? [l.soft] : [])]));

describe("interview chains", () => {
  it("has four chains of three links with unique ids", () => {
    expect(INTERVIEW_CHAINS).toHaveLength(4);
    for (const c of INTERVIEW_CHAINS) expect(c.links).toHaveLength(3);
    expect(new Set(allQs.map((q) => q.id)).size).toBe(allQs.length);
  });

  it("keys every question independently", () => {
    expect(allQs.map((q) => q.id).sort()).toEqual(Object.keys(KEY).sort());
    for (const q of allQs) {
      expect(q.options[q.answer].startsWith(KEY[q.id]), q.id).toBe(true);
      expect(grade(q, { kind: "mcq", choice: q.answer })).toBe(true);
      q.options.forEach((_, i) => i !== q.answer && expect(grade(q, { kind: "mcq", choice: i }), q.id).toBe(false));
      expect(new Set(q.options).size).toBe(q.options.length);
    }
  });

  it("spreads the right answers over more than one slot and gives links 2-3 a gentler form", () => {
    expect(new Set(allQs.map((q) => q.answer)).size).toBeGreaterThan(1);
    for (const c of INTERVIEW_CHAINS) {
      expect(c.links[0].soft).toBeUndefined();
      for (const l of c.links.slice(1)) {
        expect(l.soft).toBeDefined();
        expect(l.soft!.prompt).not.toBe(l.q.prompt);
      }
      for (const l of c.links) expect(l.hint.length).toBeGreaterThan(20);
    }
  });

  it("never lets the hint repeat the correct option", () => {
    for (const c of INTERVIEW_CHAINS) for (const l of c.links) expect(l.hint.includes(l.q.options[l.q.answer])).toBe(false);
  });
});

describe("chain flow", () => {
  const chain = INTERVIEW_CHAINS[0];
  it("asks the full form after a right answer and the soft form after a miss", () => {
    expect(nextQuestion(chain, [])!.id).toBe("ch-mutex-1");
    expect(nextQuestion(chain, [{ soft: false, correct: true }])!.id).toBe("ch-mutex-2");
    expect(nextQuestion(chain, [{ soft: false, correct: false }])!.id).toBe("ch-mutex-2s");
    expect(nextQuestion(chain, [{ soft: false, correct: false }, { soft: true, correct: true }])!.id).toBe("ch-mutex-3");
    expect(nextQuestion(chain, [{ soft: false, correct: true }, { soft: false, correct: true }, { soft: false, correct: true }])).toBeNull();
  });
  it("scores 2 per deep right, 1 per soft right, and tracks the streak", () => {
    const steps: ChainStep[] = [{ soft: false, correct: false }, { soft: true, correct: true }, { soft: false, correct: true }];
    expect(chainResult(chain, steps)).toEqual({ correct: 2, deep: 1, points: 3, max: 6, streak: 2 });
    const perfect = chainResult(chain, [0, 1, 2].map(() => ({ soft: false, correct: true })));
    expect(perfect.points).toBe(6);
    expect(chainVerdict(perfect)).toMatch(/Strong hire/);
    expect(chainVerdict(chainResult(chain, []))).toMatch(/Study/);
  });
});

describe("chain saves", () => {
  it("defaults to none, drops junk and clamps points", async () => {
    const { parseSave, DEFAULT_SAVE } = await import("@/lib/save");
    expect(DEFAULT_SAVE.chains).toEqual({});
    expect(parseSave("{}").chains).toEqual({});
    expect(parseSave(JSON.stringify({ chains: "x" })).chains).toEqual({});
    expect(parseSave(JSON.stringify({ chains: { "ch-mutex": 99, "ch-thread": 3, nope: 2, "ch-pagefault": -1, "ch-deadlock": 1.5 } })).chains).toEqual({ "ch-mutex": 6, "ch-thread": 3 });
  });
});
