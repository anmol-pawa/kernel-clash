/**
 * Interview-difficulty gym rematches: per-question time limits and best times.
 * Pure: the caller owns the clock.
 */
import { kindOf, type Question, type QuestionKind } from "./question";

/** Seconds allowed per question, by how much work the kind takes to answer. */
export const TIME_LIMITS: Record<QuestionKind, number> = {
  mcq: 45,
  multi: 60,
  order: 60,
  cycle: 60,
  translate: 60,
  victim: 60,
  track: 60,
  numeric: 90,
  bugspot: 90,
  fill: 90,
  interleave: 120,
  banker: 120,
  gantt: 150,
  incident: 150,
};

/** Reading code takes longer than reading a one-line question. */
export const CODE_MCQ_LIMIT = 60;

export function timeLimit(q: Question): number {
  const kind = kindOf(q);
  if (kind === "mcq" && "code" in q && q.code) return CODE_MCQ_LIMIT;
  return TIME_LIMITS[kind];
}

/** A winning run's record: total answering time and how many were right. */
export interface BestTime {
  ms: number;
  correct: number;
  total: number;
}

/** Is `next` a new best? Faster wins; at equal time, more right answers. */
export const beatsBest = (next: BestTime, old: BestTime | undefined) => !old || next.ms < old.ms || (next.ms === old.ms && next.correct > old.correct);

/** 83_450 → "1:23.4" (tenths, never rounded up to the next one). */
export function formatTime(ms: number): string {
  const tenths = Math.floor(Math.max(0, ms) / 100);
  const m = Math.floor(tenths / 600);
  const s = Math.floor((tenths % 600) / 10);
  return `${m}:${String(s).padStart(2, "0")}.${tenths % 10}`;
}

/** One finished interview run. */
export interface RunResult extends BestTime {
  won: boolean;
  /** questions answered wrongly or not in time, in the order asked */
  missed: { q: Question; timedOut: boolean }[];
}
