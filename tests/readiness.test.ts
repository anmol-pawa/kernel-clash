import { describe, expect, it } from "vitest";
import { READINESS_TOPICS } from "@/content/readiness";
import { GYMS } from "@/content/gyms";
import { inBank } from "@/content/questionBank";
import { DAY } from "@/game/engine/leitner";
import { levelOf, overallScore, topicReadiness, weakAreaPlan, type TopicFacts } from "@/game/engine/readiness";

const NOW = 1_000_000 * DAY;
const T: TopicFacts = { id: "t", name: "Topic", cardKeys: Array.from({ length: 20 }, (_, i) => `q${i}`), lessonIds: ["l1", "l2"], labs: [{ href: "/lab/x", name: "x" }] };
const U: TopicFacts = { id: "u", name: "Other", cardKeys: T.cardKeys, lessonIds: [], labs: [] };
const P = (over: Partial<Parameters<typeof topicReadiness>[1]> = {}) => ({ deck: {}, lessons: [], badges: [], now: NOW, ...over });

describe("topicReadiness", () => {
  it("is zero and 'new' with no progress", () => {
    const r = topicReadiness(T, P());
    expect(r).toMatchObject({ score: 0, level: "new", seen: 0, nextLesson: "l1" });
  });
  it("hand-computed: 20 cards all in box 5 + both lessons + badge = 100", () => {
    const deck = Object.fromEntries(T.cardKeys.map((k) => [k, { box: 5, due: NOW + DAY }]));
    expect(topicReadiness(T, P({ deck, lessons: ["l1", "l2"], badges: ["t"] })).score).toBe(100);
  });
  it("hand-computed: 10 cards in box 3 (strength .5, reach .5) + one lesson of two = 50*.25 + 30*.5 = 27.5 -> 28", () => {
    const deck = Object.fromEntries(T.cardKeys.slice(0, 10).map((k) => [k, { box: 3, due: NOW + DAY }]));
    const r = topicReadiness(T, P({ deck, lessons: ["l1"] }));
    expect(r.score).toBe(28);
    expect(r.level).toBe("shaky");
    expect(r.nextLesson).toBe("l2");
  });
  it("counts shaky (box 1) and due cards; ignores cards of other topics", () => {
    const deck = { q0: { box: 1, due: NOW - 1 }, q1: { box: 2, due: NOW + 5 }, zzz: { box: 1, due: NOW - 1 } };
    const r = topicReadiness(T, P({ deck }));
    expect(r).toMatchObject({ seen: 2, shaky: 1, due: 1 });
  });
  it("a topic with no lessons never divides by zero", () => {
    expect(topicReadiness(U, P({ badges: ["u"] })).score).toBe(20);
    expect(topicReadiness(U, P({ badges: ["u"] })).level).toBe("shaky");
  });
  it("levels", () => {
    expect([levelOf(0, false), levelOf(10, true), levelOf(35, true), levelOf(64, true), levelOf(65, true)]).toEqual(["new", "shaky", "building", "building", "ready"]);
  });
});

describe("weakAreaPlan", () => {
  const deckT = { q0: { box: 1, due: NOW - 1 } };
  const rs = [topicReadiness(T, P({ deck: deckT })), topicReadiness(U, P({ badges: ["u"], deck: Object.fromEntries(T.cardKeys.map((k) => [k, { box: 5, due: NOW + DAY }])) }))];
  it("ranks the weakest first with lesson, review, lab, battle steps in order", () => {
    const plan = weakAreaPlan([T, U], rs);
    expect(plan[0].topic.id).toBe("t");
    expect(plan[0].steps.map((s) => s.kind)).toEqual(["lesson", "review", "lab", "battle"]);
    expect(plan[0].steps[0].href).toBe("/learn/t");
    expect(plan[0].steps[3].href).toBe("/gym/t");
  });
  it("leaves ready topics out and caps the list", () => {
    expect(rs[1].level).toBe("ready");
    expect(weakAreaPlan([T, U], rs).map((p) => p.topic.id)).toEqual(["t"]);
    const many = Array.from({ length: 9 }, (_, i) => ({ ...T, id: `g${i}` }));
    expect(weakAreaPlan(many, many.map((m) => topicReadiness(m, P()))).length).toBe(4);
  });
  it("overall is the mean", () => {
    expect(overallScore([{ score: 10 }, { score: 31 }] as never)).toBe(21);
    expect(overallScore([])).toBe(0);
  });
});

describe("READINESS_TOPICS content binding", () => {
  it("one topic per gym with live card keys, lessons and a lab", () => {
    expect(READINESS_TOPICS.map((t) => t.id)).toEqual(GYMS.map((g) => g.id));
    for (const t of READINESS_TOPICS) {
      expect(t.cardKeys.length, t.id).toBeGreaterThan(REACH);
      expect(t.cardKeys.every(inBank), t.id).toBe(true);
      expect(t.lessonIds.length, t.id).toBeGreaterThan(0);
      expect(t.labs.length, t.id).toBeGreaterThan(0);
    }
  });
});
const REACH = 19;
