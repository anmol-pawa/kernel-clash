import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, isMet, unlock, type Facts } from "@/game/engine/achievements";
import { LABS_DONE, labsSolved } from "@/lib/labs";
import { trainerFacts } from "@/lib/trainer";
import { DEFAULT_SAVE, parseSave, type SaveData } from "@/lib/save";
import { KERNELDEX, dexCounts } from "@/content/kerneldex";
import { GYMS } from "@/content/gyms";
import { INTERVIEW_CHAINS } from "@/content/interviewChains";
import { LESSON_IDS } from "@/content/lessons";
import { ALL_FOES } from "@/content/league";
import { STARTERS } from "@/content/starters";
import { CHALLENGES } from "@/game/sim/schedLab";
import { ALLOC_CHALLENGES } from "@/game/sim/allocLab";
import { VM_CHALLENGES } from "@/game/sim/vmLab";
import { CONC_CHALLENGES } from "@/game/sim/concLab";
import { J_CHALLENGES } from "@/game/sim/journalLab";
import { SHELL_CHALLENGES } from "@/game/sim/shellLab";
import { DIAGS } from "@/game/sim/straceLab";
import { PERF_DIAGS } from "@/game/sim/perfLab";

const noLabs = labsSolved(() => null);
const allLabs = Object.fromEntries(Object.entries(LABS_DONE).map(([k, v]) => [k, v.total])) as typeof noLabs;

/** A save with everything one playthrough can finish. */
function complete(): SaveData {
  const starter = STARTERS[0];
  return {
    ...DEFAULT_SAVE,
    starter: starter.id,
    evolved: [starter.id],
    badges: GYMS.map((g) => g.id),
    caught: ["glitchit"],
    lessons: [...LESSON_IDS],
    leitner: Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`q${i}`, { box: 5, due: 0 }])),
    daily: { last: "2026-12-27", score: 5, streak: 7, best: 7 },
    interviewBest: { points: 16, max: 20, correct: 8, total: 10 },
    chains: Object.fromEntries(INTERVIEW_CHAINS.map((c) => [c.id, c.links.length * 2])),
    league: ALL_FOES.map((f) => f.id),
    bestTimes: Object.fromEntries(GYMS.map((g) => [g.id, { ms: 1000, correct: 6, total: 6 }])),
  };
}

describe("lab totals", () => {
  it("match the lab catalogs", () => {
    expect(Object.fromEntries(Object.entries(LABS_DONE).map(([k, v]) => [k, v.total]))).toEqual({
      sched: CHALLENGES.length,
      alloc: ALLOC_CHALLENGES.length,
      vm: VM_CHALLENGES.length,
      conc: CONC_CHALLENGES.length,
      journal: J_CHALLENGES.length,
      shell: SHELL_CHALLENGES.length,
      strace: Object.keys(DIAGS).length,
      perf: Object.keys(PERF_DIAGS).length,
    });
  });
  it("counts distinct stored ids, capped, and ignores junk", () => {
    const store: Record<string, string> = { [LABS_DONE.sched.key]: '["a","a","b",3]', [LABS_DONE.shell.key]: '["1","2","3","4","5","6"]', [LABS_DONE.vm.key]: "not json" };
    expect(labsSolved((k) => store[k] ?? null)).toEqual({ ...noLabs, sched: 2, shell: LABS_DONE.shell.total });
    expect(
      labsSolved(() => {
        throw new Error("blocked");
      }),
    ).toEqual(noLabs);
  });
});

describe("achievements", () => {
  const unmet = (f: Facts) => ACHIEVEMENTS.filter((a) => !isMet(a, f)).map((a) => a.id);

  it("has unique ids", () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });
  it("gives a fresh save nothing", () => {
    expect(unmet(trainerFacts(DEFAULT_SAVE, noLabs))).toHaveLength(ACHIEVEMENTS.length);
  });
  it("can all be earned by one playthrough", () => {
    expect(unmet(trainerFacts(complete(), allLabs))).toEqual([]);
  });
  it("counts exactly the creatures one save can record", () => {
    const s = complete();
    const f = trainerFacts(s, noLabs);
    expect(dexCounts(s).caught).toBe(f.catchable);
    expect(f.catchable).toBe(KERNELDEX.length - 4);
  });
  it("needs the full target", () => {
    const s = complete();
    expect(unmet(trainerFacts({ ...s, badges: s.badges.slice(1) }, allLabs))).toContain("all-badges");
    expect(unmet(trainerFacts({ ...s, interviewBest: { points: 15, max: 20, correct: 8, total: 10 } }, allLabs))).toEqual(["mock"]);
    expect(unmet(trainerFacts(s, { ...allLabs, vm: 0 }))).toEqual(["lab-all"]);
  });
  it("keeps the first date and returns the same object when nothing is new", () => {
    const f = trainerFacts({ ...DEFAULT_SAVE, badges: [GYMS[0].id] }, noLabs);
    const first = unlock({}, f, "2026-01-01");
    expect(first).toEqual({ "first-badge": "2026-01-01" });
    expect(unlock(first, f, "2026-02-02")).toBe(first);
    expect(unlock(first, trainerFacts(DEFAULT_SAVE, noLabs), "2026-02-02")).toBe(first);
  });
  it("loads old saves and drops unknown or malformed entries", () => {
    expect(parseSave('{"version":1,"badges":["basics"]}').achievements).toEqual({});
    expect(parseSave('{"achievements":{"evolve":"2026-12-27","nope":"2026-12-27","mock":"soon"}}').achievements).toEqual({ evolve: "2026-12-27" });
  });
});
