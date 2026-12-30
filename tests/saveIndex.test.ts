import { describe, expect, it } from "vitest";
import { GYMS } from "@/content/gyms";
import { INTERVIEW_CHAINS } from "@/content/interviewChains";
import { LESSONS, lessonsOf } from "@/content/lessons";
import { CHAIN_INDEX, LESSON_IDS, LESSON_INDEX } from "@/content/saveIndex";

describe("save index", () => {
  it("lists every lesson under its gym, in order", () => {
    for (const g of GYMS) expect(LESSON_INDEX[g.id] ?? [], g.id).toEqual(lessonsOf(g.id).map((l) => l.id));
    expect([...LESSON_IDS].sort()).toEqual(LESSONS.map((l) => l.id).sort());
  });

  it("lists every chain with its top score", () => {
    expect(CHAIN_INDEX).toEqual(INTERVIEW_CHAINS.map((c) => ({ id: c.id, max: c.links.length * 2 })));
  });
});
