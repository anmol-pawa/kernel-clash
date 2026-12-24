import { describe, expect, it } from "vitest";
import { ALL_FOES, FIGHTABLE } from "@/content/league";
import { leagueCards, leagueSnippet } from "@/content/leagueCards";
import { cardsStatus, foeHp, MAX_FAILS, PHASE_HP, playerHp } from "@/game/engine/league";
import { CHALLENGES, gradeChallenge, solutions } from "@/game/sim/schedLab";
import { CONC_CHALLENGES, CONC_PATCHES, checkConcChallenge } from "@/game/sim/concLab";
import { J_CHALLENGES, JMODES, checkJChallenge } from "@/game/sim/journalLab";
import { gradeVmChallenge, VM_CHALLENGES } from "@/game/sim/vmLab";
import { fightVmConfig } from "@/components/battle/VmFightLab";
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
  const foes = ALL_FOES.filter((e) => FIGHTABLE.includes(e.id));

  it("lists only real foes", () => expect(foes.map((f) => f.id)).toEqual([...FIGHTABLE]));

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
        expect(["sched", "vm", "conc", "journal"]).toContain(p.lab);
        if (p.lab === "conc") expect(CONC_PATCHES[p.challenge!]).toBeDefined();
        if (p.lab === "sched") expect(solutions(CHALLENGES.find((c) => c.id === p.challenge)!).length).toBeGreaterThan(0);
      } else {
        expect(leagueSnippet(p.snippet!)).toBeDefined();
      }
    }
  });

  it("the memory lab fails on the default FIFO (15 faults) and passes with LRU (12)", () => {
    const ch = VM_CHALLENGES.find((c) => c.id === "vm-lru")!;
    const run = (policy: "fifo" | "lru") => gradeVmChallenge(ch, fightVmConfig(ch, policy));
    expect([run("fifo").ok, run("fifo").stats.faults]).toEqual([false, 15]);
    expect([run("lru").ok, run("lru").stats.faults]).toEqual([true, 12]);
  });

  it("the lock-order lab: the explorer passes only the global-order fix", () => {
    const ch = CONC_CHALLENGES.find((c) => c.id === "lock-order")!;
    const results = CONC_PATCHES["lock-order"]!.map((p) => [p.id, checkConcChallenge(ch, p.src)] as const);
    expect(results.filter(([, r]) => r.passed).map(([id]) => id)).toEqual(["order"]);
    // every wrong pick fails for the reason the lab teaches, not a typo
    for (const [id, r] of results) if (id !== "order") expect(r.message).toMatch(/^DEADLOCK/);
  });

  it("the lost-wakeup lab: only the while loop survives every schedule", () => {
    const ch = CONC_CHALLENGES.find((c) => c.id === "lost-wakeup")!;
    const patches = CONC_PATCHES["lost-wakeup"]!;
    expect(patches.filter((p) => checkConcChallenge(ch, p.src).passed).map((p) => p.id)).toEqual(["while"]);
    // wrong picks fail on behaviour (assert or hang), never on a parse error
    for (const p of patches) if (p.id !== "while") expect(checkConcChallenge(ch, p.src).message).toMatch(/^(FAILS|DEADLOCK)/);
    // without spurious wakeups the unguarded wait really is the classic lost wakeup, and "if" would look fine
    const strict = (id: string) => checkConcChallenge(ch, patches.find((p) => p.id === id)!.src.replace("spurious\n", ""));
    expect(strict("as-is").message).toMatch(/^DEADLOCK/);
    expect(strict("signal-late").message).toMatch(/^DEADLOCK/);
    expect(strict("if").passed).toBe(true);
  });

  it("the journaling lab: only ordered mode is safe with one data write", () => {
    const ch = J_CHALLENGES.find((c) => c.id === "j2")!;
    expect(JMODES.filter((m) => checkJChallenge(ch, m))).toEqual(["ordered"]);
  });

  it("the convoy lab rejects the default FCFS and accepts shortest job first", () => {
    const convoy = CHALLENGES.find((c) => c.id === "convoy")!;
    expect(gradeChallenge(convoy, { id: "fcfs", quantum: 3 }).ok).toBe(false);
    expect(gradeChallenge(convoy, { id: "sjf", quantum: 3 }).ok).toBe(true);
  });
});
