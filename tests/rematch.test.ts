import { describe, expect, it } from "vitest";
import { GYM_QUESTIONS } from "@/content/gymQuestions";
import { GYMS } from "@/content/gyms";
import { BATTLE_TURNS, INTERVIEW_GENERATED, POOLS, interviewBattleQuestions } from "@/content/pools";
import { STARTERS, starterFighter } from "@/content/starters";
import { initialState, reducer } from "@/game/engine/battle";
import { cardKey, type Deck } from "@/game/engine/leitner";
import { questionProblems, kindOf } from "@/game/engine/question";
import { beatsBest, CODE_MCQ_LIMIT, formatTime, TIME_LIMITS, timeLimit } from "@/game/engine/rematch";
import { xpForLevel } from "@/game/engine/xp";
import { bossFighter } from "@/game/world/gymBattle";
import { DEFAULT_SAVE, parseSave } from "@/lib/save";

const SEEDS = Array.from({ length: 60 }, (_, i) => 1_700_000_000 + i * 997);

describe("interview rematch questions", () => {
  it.each(GYMS.map((g) => g.id))("%s: six well-formed variants, never a showcase question", (id) => {
    const showcase = new Set(GYM_QUESTIONS[id].map((q) => q.id));
    const generators = new Set(POOLS[id].generators.map((g) => g.make(0).id.split("#")[0]));
    for (const seed of SEEDS) {
      const qs = interviewBattleQuestions(id, seed, {});
      expect(qs).toHaveLength(BATTLE_TURNS);
      expect(new Set(qs.map((q) => q.id)).size).toBe(BATTLE_TURNS);
      expect(qs.filter((q) => showcase.has(q.id))).toEqual([]);
      expect(qs.filter((q) => generators.has(cardKey(q)))).toHaveLength(INTERVIEW_GENERATED);
      for (const q of qs) expect(questionProblems(q), q.id).toEqual([]);
    }
    expect(interviewBattleQuestions(id, 5, {})).toEqual(interviewBattleQuestions(id, 5, {}));
  });

  it("prefers authored questions that were never answered", () => {
    const showcase = new Set(GYM_QUESTIONS.basics.map((q) => q.id));
    const hidden = POOLS.basics.authored.filter((q) => !showcase.has(q.id));
    const unseen = hidden.slice(0, 3).map((q) => q.id);
    const deck: Deck = Object.fromEntries(hidden.slice(3).map((q) => [q.id, { box: 1, due: 0 }]));
    const ids = interviewBattleQuestions("basics", 9, deck).map((q) => q.id);
    for (const id of unseen) expect(ids).toContain(id);
  });

  // the partner beat this boss once, so it is at least at the gym's par level
  it.each(GYMS.map((g) => g.id))("%s: a slow perfect run beats the boss", (id) => {
    const gym = GYMS.find((g) => g.id === id)!;
    const par = 5 + gym.n;
    for (const starter of STARTERS)
      for (const seed of SEEDS) {
        const qs = interviewBattleQuestions(id, seed, {});
        let s = reducer(initialState(starterFighter(starter, xpForLevel(par), false), bossFighter(gym), qs.length), { type: "ready" });
        for (let i = 0; s.phase === "ask"; i++) {
          const move = qs[i].move;
          s = reducer(reducer(s, { type: "answer", correct: true, power: move.power, seconds: 40, moveType: move.type }), { type: "next" });
        }
        expect(s.phase, `${starter.id} ${seed}`).toBe("victory");
      }
  });
});

describe("time limits and best times", () => {
  it("limits by the work a kind takes", () => {
    for (const g of GYMS)
      for (const q of interviewBattleQuestions(g.id, 3, {})) {
        const want = kindOf(q) === "mcq" && "code" in q && q.code ? CODE_MCQ_LIMIT : TIME_LIMITS[kindOf(q)];
        expect(timeLimit(q)).toBe(want);
      }
    expect(TIME_LIMITS.gantt).toBeGreaterThan(TIME_LIMITS.mcq);
  });

  it("formats tenths without rounding up", () => {
    expect(formatTime(83_499)).toBe("1:23.4");
    expect(formatTime(59_999)).toBe("0:59.9");
    expect(formatTime(600_000)).toBe("10:00.0");
  });

  it("keeps the faster run, then the more accurate one", () => {
    const old = { ms: 1000, correct: 5, total: 6 };
    expect(beatsBest(old, undefined)).toBe(true);
    expect(beatsBest({ ...old, ms: 999 }, old)).toBe(true);
    expect(beatsBest({ ...old, ms: 1001, correct: 6 }, old)).toBe(false);
    expect(beatsBest({ ...old, correct: 6 }, old)).toBe(true);
    expect(beatsBest(old, old)).toBe(false);
  });

  it("migrates old saves and drops malformed records", () => {
    expect(parseSave(JSON.stringify({ version: 1, badges: ["basics"] })).bestTimes).toEqual({});
    const good = { ms: 1200, correct: 5, total: 6 };
    const raw = JSON.stringify({ ...DEFAULT_SAVE, bestTimes: { basics: good, processes: { ms: -1, correct: 1, total: 6 }, nope: good, sync: { ms: 10, correct: 7, total: 6 } } });
    expect(parseSave(raw).bestTimes).toEqual({ basics: good });
  });
});
