import { GYMS } from "@/content/gyms";
import { CHAMPION, ELITES, type Elite } from "@/content/league";

/** The League opens once every gym badge is earned. */
export const leagueUnlocked = (badges: readonly string[]): boolean => GYMS.every((g) => badges.includes(g.id));

export type FoeState = "locked" | "open" | "defeated";

/** Elites can be fought in any order; the champion needs all four elites down. */
export function foeState(id: string, defeated: readonly string[], badges: readonly string[]): FoeState {
  if (defeated.includes(id)) return "defeated";
  if (!leagueUnlocked(badges)) return "locked";
  if (id === CHAMPION.id) return ELITES.every((e) => defeated.includes(e.id)) ? "open" : "locked";
  return ELITES.some((e) => e.id === id) ? "open" : "locked";
}

/** The ending plays once, when the champion is beaten. */
export const hasWonLeague = (defeated: readonly string[]): boolean => defeated.includes(CHAMPION.id);

/** A run through one foe's phases. Three failed attempts in total lose the run. */
export const MAX_FAILS = 3;
export interface Run {
  foe: string;
  phase: number;
  fails: number;
  status: "playing" | "won" | "lost";
}

export const startRun = (foe: Elite): Run => ({ foe: foe.id, phase: 0, fails: 0, status: "playing" });

/** Apply the result of the current phase: a pass advances, a fail retries (and counts). */
export function advance(run: Run, foe: Elite, passed: boolean): Run {
  if (run.status !== "playing") return run;
  if (passed) {
    const phase = run.phase + 1;
    return phase >= foe.phases.length ? { ...run, phase, status: "won" } : { ...run, phase };
  }
  const fails = run.fails + 1;
  return { ...run, fails, status: fails >= MAX_FAILS ? "lost" : "playing" };
}

/** Is `right` out of `asked` enough to pass a cards phase? */
export const cardsPassed = (right: number, need: number): boolean => right >= need;

/** Overall League progress, 0..5 foes beaten. */
export const leagueProgress = (defeated: readonly string[]) => ({ done: [...ELITES, CHAMPION].filter((e) => defeated.includes(e.id)).length, total: ELITES.length + 1 });
