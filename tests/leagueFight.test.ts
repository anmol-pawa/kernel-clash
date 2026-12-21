import { describe, expect, it } from "vitest";
import { BUGSPOT_QUESTIONS } from "@/content/bugspotQuestions";
import { ELITES, FIGHTABLE } from "@/content/league";
import { leagueCards } from "@/content/leagueCards";
import { cardsStatus, foeHp, MAX_FAILS, PHASE_HP, playerHp } from "@/game/engine/league";
import { CHALLENGES, gradeChallenge, solutions } from "@/game/sim/schedLab";
import { ELITE_ART } from "@/game/sprites";

describe("League fight rules", () => {
  it("ends a cards phase as soon as it is decided", () => {
    expect(cardsStatus(3, 2, 6, 4)).toBe("playing");
    expect(cardsStatus(4, 0, 6, 4)).toBe("passed");
    expect(cardsStatus(2, 3, 6, 4)).toBe("failed");
  });

  it("drains the foe by phase and by card, and the player by failed round", () => {
    expect(foeHp(3, 0)).toBe(3 * PHASE_HP);
    expect(foeHp(3, 0, 1 / 4)).toBe(275);
    expect(foeHp(3, 2)).toBe(100);
    expect(foeHp(3, 3)).toBe(0);
    expect([0, 1, 2, MAX_FAILS].map((f) => playerHp(100, f))).toEqual([100, 67, 34, 0]);
  });
});

describe("playable League foes", () => {
  const foes = ELITES.filter((e) => FIGHTABLE.includes(e.id));

  it("lists only elites", () => expect(foes.map((f) => f.id)).toEqual([...FIGHTABLE]));

  it.each(foes)("$id has art and every phase can be played", (foe) => {
    expect(ELITE_ART[foe.id]).toBeDefined();
    for (const p of foe.phases) {
      if (p.kind === "cards") {
        for (const seed of [1, 99, 12345]) {
          const hand = leagueCards(p, seed, {}, 0);
          expect(hand).toHaveLength(p.asked!);
          expect(new Set(hand.map((q) => q.id)).size).toBe(p.asked);
        }
      } else if (p.kind === "lab") {
        // only the scheduler lab is wired into the fight so far
        expect(p.lab).toBe("sched");
        expect(solutions(CHALLENGES.find((c) => c.id === p.challenge)!).length).toBeGreaterThan(0);
      } else {
        expect(BUGSPOT_QUESTIONS.some((q) => q.id === p.snippet)).toBe(true);
      }
    }
  });

  it("the convoy lab rejects the default FCFS and accepts shortest job first", () => {
    const convoy = CHALLENGES.find((c) => c.id === "convoy")!;
    expect(gradeChallenge(convoy, { id: "fcfs", quantum: 3 }).ok).toBe(false);
    expect(gradeChallenge(convoy, { id: "sjf", quantum: 3 }).ok).toBe(true);
  });
});
