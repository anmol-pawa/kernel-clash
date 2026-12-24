import { describe, expect, it } from "vitest";
import { BUGSPOT_QUESTIONS } from "@/content/bugspotQuestions";
import { GYMS } from "@/content/gyms";
import { ALL_FOES, CHAMPION, ELITES, ENDING_LINES } from "@/content/league";
import { LOCKFREE_BUGSPOT } from "@/content/lockfreeSnippets";
import { POOLS } from "@/content/pools";
import { addHallEntry, HALL_LIMIT, advance, cardsPassed, foeState, hasWonLeague, leagueProgress, leagueUnlocked, MAX_FAILS, startRun } from "@/game/engine/league";
import { CHALLENGES } from "@/game/sim/schedLab";
import { VM_CHALLENGES } from "@/game/sim/vmLab";
import { CONC_CHALLENGES } from "@/game/sim/concLab";
import { J_CHALLENGES } from "@/game/sim/journalLab";
import { parseSave } from "@/lib/save";

const ALL = GYMS.map((g) => g.id);
const labIds = { sched: CHALLENGES.map((c) => c.id), vm: VM_CHALLENGES.map((c) => c.id), conc: CONC_CHALLENGES.map((c) => c.id), journal: J_CHALLENGES.map((c) => c.id) };
const snippetIds = new Set([...BUGSPOT_QUESTIONS, ...LOCKFREE_BUGSPOT].map((q) => q.id));

describe("league content binds to real banks", () => {
  it("has four elites and a champion, unique ids", () => {
    expect(ELITES.map((e) => e.id)).toEqual(["scheduler", "memory", "concurrency", "storage"]);
    expect(new Set(ALL_FOES.map((f) => f.id)).size).toBe(5);
  });
  it("every phase names real gyms, labs and snippets", () => {
    for (const f of ALL_FOES) {
      expect(f.phases.map((p) => p.kind)).toContain("cards");
      for (const p of f.phases) {
        if (p.kind === "cards") {
          expect(p.gyms!.length).toBeGreaterThan(0);
          for (const g of p.gyms!) expect(POOLS[g], g).toBeDefined();
          expect(p.need!).toBeLessThanOrEqual(p.asked!);
          expect(p.need!).toBeGreaterThan(p.asked! / 2);
        } else if (p.kind === "lab") expect(labIds[p.lab!], `${f.id}:${p.challenge}`).toContain(p.challenge);
        else expect(snippetIds.has(p.snippet!), p.snippet).toBe(true);
      }
    }
  });
  it("elites cover all three phase kinds in order; the champion is longer", () => {
    for (const e of ELITES) expect(e.phases.map((p) => p.kind)).toEqual(["cards", "lab", "code"]);
    expect(CHAMPION.phases.length).toBeGreaterThan(3);
  });
  it("the elites together cover the card pools of the later gyms", () => {
    const covered = new Set(ELITES.flatMap((e) => e.phases.flatMap((p) => p.gyms ?? [])));
    for (const g of ["processes", "scheduling", "linux", "memory", "virtual", "sync", "deadlocks", "lockfree", "storage", "isolation"]) expect(covered.has(g), g).toBe(true);
  });
  it("has ending text", () => expect(ENDING_LINES.length).toBeGreaterThanOrEqual(3));
});

describe("gating", () => {
  it("is locked until all twelve badges", () => {
    expect(leagueUnlocked(ALL.slice(0, 11))).toBe(false);
    expect(leagueUnlocked(ALL)).toBe(true);
    expect(foeState("scheduler", [], ALL.slice(0, 11))).toBe("locked");
  });
  it("opens elites in any order, the champion after all four", () => {
    expect(foeState("storage", [], ALL)).toBe("open");
    expect(foeState("champion", ["scheduler", "memory", "concurrency"], ALL)).toBe("locked");
    expect(foeState("champion", ELITES.map((e) => e.id), ALL)).toBe("open");
    expect(foeState("memory", ["memory"], ALL)).toBe("defeated");
    expect(foeState("nope", [], ALL)).toBe("locked");
  });
  it("tracks progress and the ending", () => {
    expect(hasWonLeague(["scheduler"])).toBe(false);
    expect(hasWonLeague(["champion"])).toBe(true);
    expect(leagueProgress(["scheduler", "champion"])).toEqual({ done: 2, total: 5 });
  });
});

describe("run flow", () => {
  const foe = ELITES[0];
  it("passes through every phase to a win", () => {
    let r = startRun(foe);
    for (let i = 0; i < foe.phases.length; i++) {
      expect(r.status).toBe("playing");
      expect(r.phase).toBe(i);
      r = advance(r, foe, true);
    }
    expect(r.status).toBe("won");
  });
  it("a fail retries the phase; three fails lose", () => {
    let r = advance(startRun(foe), foe, false);
    expect(r).toMatchObject({ phase: 0, fails: 1, status: "playing" });
    r = advance(advance(r, foe, false), foe, false);
    expect(r.status).toBe("lost");
    expect(r.fails).toBe(MAX_FAILS);
    expect(advance(r, foe, true)).toBe(r);
  });
  it("cards threshold", () => {
    expect(cardsPassed(4, 4)).toBe(true);
    expect(cardsPassed(3, 4)).toBe(false);
  });
});

describe("hall of fame", () => {
  const e = { day: "2026-12-25", partner: "bytling", evolved: true, level: 30 };
  it("keeps the first win and the latest ones", () => {
    let hall: (typeof e)[] = [];
    for (let level = 1; level <= HALL_LIMIT + 5; level++) hall = addHallEntry(hall, { ...e, level });
    expect(hall).toHaveLength(HALL_LIMIT);
    expect(hall[0]!.level).toBe(1);
    expect(hall.at(-1)!.level).toBe(HALL_LIMIT + 5);
  });
  it("old saves get an empty hall; junk is dropped", () => {
    expect(parseSave(JSON.stringify({ version: 1 })).hall).toEqual([]);
    expect(parseSave(JSON.stringify({ hall: "x" })).hall).toEqual([]);
    expect(parseSave(JSON.stringify({ hall: [e, null, { ...e, partner: "x" }, { ...e, day: "soon" }, { ...e, level: 1.5 }] })).hall).toEqual([e]);
  });
});

describe("save", () => {
  it("old saves migrate to an empty league", () => expect(parseSave(JSON.stringify({ version: 1, badges: [] })).league).toEqual([]));
  it("keeps known foes, drops junk and duplicates", () => {
    expect(parseSave(JSON.stringify({ league: ["memory", "memory", "x", 3, "champion"] })).league).toEqual(["memory", "champion"]);
    expect(parseSave(JSON.stringify({ league: "bad" })).league).toEqual([]);
  });
});
