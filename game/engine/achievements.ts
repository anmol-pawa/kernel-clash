/**
 * Achievements: each one reads a count out of the player's facts and unlocks
 * when it reaches its target. Pure: the caller supplies the facts and the day.
 */
export interface Facts {
  badges: number;
  evolved: number;
  /** creatures recorded in the Kerneldex, and the most one save can record */
  caught: number;
  catchable: number;
  lessons: number;
  lessonTotal: number;
  /** best daily-challenge streak, and the last daily score out of `dailyLength` */
  dailyBest: number;
  dailyScore: number;
  dailyLength: number;
  /** best mock-interview points as a whole percentage */
  mockPct: number;
  chainsPerfect: number;
  chainTotal: number;
  elites: number;
  eliteTotal: number;
  champion: number;
  rematches: number;
  gymTotal: number;
  labs: number;
  labTotal: number;
  /** review cards sitting in the top Leitner box */
  mastered: number;
}

export interface Achievement {
  id: string;
  name: string;
  goal: string;
  /** [how far, target] */
  progress: (f: Facts) => [number, number];
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: "first-badge", name: "Power On", goal: "Earn your first gym badge.", progress: (f) => [f.badges, 1] },
  { id: "half-badges", name: "Halfway Booted", goal: "Earn 6 gym badges.", progress: (f) => [f.badges, 6] },
  { id: "all-badges", name: "Fully Booted", goal: "Earn every gym badge.", progress: (f) => [f.badges, f.gymTotal] },
  { id: "evolve", name: "Major Release", goal: "Evolve your partner.", progress: (f) => [f.evolved, 1] },
  { id: "dex", name: "Full Index", goal: "Record every creature your partner path can reach.", progress: (f) => [f.caught, f.catchable] },
  { id: "study", name: "Page Turner", goal: "Pass 10 lesson checks.", progress: (f) => [f.lessons, 10] },
  { id: "scholar", name: "No Page Faults", goal: "Pass every lesson check.", progress: (f) => [f.lessons, f.lessonTotal] },
  { id: "recall", name: "Warm Cache", goal: "Get 25 review cards into the top box.", progress: (f) => [f.mastered, 25] },
  { id: "daily-ace", name: "Clean Run", goal: "Score full marks on a daily challenge.", progress: (f) => [f.dailyScore, f.dailyLength] },
  { id: "streak", name: "Uptime", goal: "Play the daily challenge 7 days in a row.", progress: (f) => [f.dailyBest, 7] },
  { id: "mock", name: "Strong Hire", goal: "Score at least 80% in a mock interview.", progress: (f) => [f.mockPct, 80] },
  { id: "chains", name: "Follow Through", goal: "Get full points on every follow-up chain.", progress: (f) => [f.chainsPerfect, f.chainTotal] },
  { id: "lab-first", name: "Hands On", goal: "Solve a lab challenge.", progress: (f) => [f.labs, 1] },
  { id: "lab-all", name: "Lab Rat", goal: "Solve every lab challenge.", progress: (f) => [f.labs, f.labTotal] },
  { id: "rematch", name: "On the Clock", goal: "Win an interview rematch.", progress: (f) => [f.rematches, 1] },
  { id: "rematch-all", name: "Loop Cleared", goal: "Win an interview rematch in every gym.", progress: (f) => [f.rematches, f.gymTotal] },
  { id: "elite", name: "League Debut", goal: "Beat one League elite.", progress: (f) => [f.elites, 1] },
  { id: "champion", name: "Root Access", goal: "Beat the League Champion.", progress: (f) => [f.champion, 1] },
];

const BY_ID = new Set(ACHIEVEMENTS.map((a) => a.id));
export const isAchievementId = (id: string) => BY_ID.has(id);

export const isMet = (a: Achievement, f: Facts) => {
  const [have, need] = a.progress(f);
  return need > 0 && have >= need;
};

/**
 * Stamp newly met achievements with `day`. An achievement once earned stays
 * earned (its date never moves). Returns `earned` itself when nothing is new.
 */
export function unlock(earned: Record<string, string>, f: Facts, day: string): Record<string, string> {
  const fresh = ACHIEVEMENTS.filter((a) => !Object.hasOwn(earned, a.id) && isMet(a, f));
  return fresh.length ? { ...earned, ...Object.fromEntries(fresh.map((a) => [a.id, day])) } : earned;
}
