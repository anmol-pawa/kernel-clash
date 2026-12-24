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

/** A cards phase ends as soon as it is decided: `need` right, or too many wrong to get there. */
export function cardsStatus(right: number, wrong: number, asked: number, need: number): "playing" | "passed" | "failed" {
  if (cardsPassed(right, need)) return "passed";
  return wrong > asked - need ? "failed" : "playing";
}

/** The foe's HP bar is the fight's progress: this much per phase. */
export const PHASE_HP = 100;

/** Foe HP with `phase` phases cleared and `part` (0..1) of the current one done. */
export const foeHp = (phases: number, phase: number, part = 0): number => Math.max(0, Math.round(PHASE_HP * (phases - phase - Math.min(1, Math.max(0, part)))));

/** The player's HP bar is the tries left: each failed phase costs an equal share. */
export const playerHp = (maxHp: number, fails: number): number => Math.ceil((maxHp * Math.max(0, MAX_FAILS - fails)) / MAX_FAILS);

/** Overall League progress, 0..5 foes beaten. */
export const leagueProgress = (defeated: readonly string[]) => ({ done: [...ELITES, CHAMPION].filter((e) => defeated.includes(e.id)).length, total: ELITES.length + 1 });

/** One Champion victory, as remembered by the Hall of Fame. */
export interface HallEntry {
  /** local calendar day, YYYY-MM-DD */
  day: string;
  /** starter id of the partner that won */
  partner: string;
  evolved: boolean;
  level: number;
}

export const HALL_LIMIT = 10;

/** Add a victory, keeping the very first one and the most recent others. */
export function addHallEntry(hall: readonly HallEntry[], e: HallEntry): HallEntry[] {
  const next = [...hall, e];
  return next.length > HALL_LIMIT ? [next[0]!, ...next.slice(1 - HALL_LIMIT)] : next;
}
