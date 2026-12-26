/** Turns a save (plus lab progress) into the numbers achievements and the trainer card read. */
import { GYMS } from "@/content/gyms";
import { INTERVIEW_CHAINS } from "@/content/interviewChains";
import { dexCounts } from "@/content/kerneldex";
import { LESSON_IDS } from "@/content/lessons";
import { ELITES, CHAMPION } from "@/content/league";
import { STARTERS } from "@/content/starters";
import type { Facts } from "@/game/engine/achievements";
import { DAILY_LENGTH } from "@/game/engine/daily";
import { BOXES } from "@/game/engine/leitner";
import { LABS_DONE, type LabId } from "./labs";
import type { SaveData } from "./save";

export function trainerFacts(s: SaveData, labs: Record<LabId, number>): Facts {
  const dex = dexCounts(s);
  const best = s.interviewBest;
  return {
    badges: s.badges.length,
    evolved: s.evolved.length,
    caught: dex.caught,
    // the other starters and their evolutions can't be recorded on this save
    catchable: dex.total - (STARTERS.length - 1) * 2,
    lessons: s.lessons.length,
    lessonTotal: LESSON_IDS.size,
    dailyBest: s.daily.best,
    dailyScore: s.daily.score,
    dailyLength: DAILY_LENGTH,
    mockPct: best && best.max > 0 ? Math.floor((best.points * 100) / best.max) : 0,
    chainsPerfect: INTERVIEW_CHAINS.filter((c) => s.chains[c.id] === c.links.length * 2).length,
    chainTotal: INTERVIEW_CHAINS.length,
    elites: ELITES.filter((e) => s.league.includes(e.id)).length,
    eliteTotal: ELITES.length,
    champion: s.league.includes(CHAMPION.id) ? 1 : 0,
    rematches: Object.keys(s.bestTimes).length,
    gymTotal: GYMS.length,
    labs: Object.values(labs).reduce((a, b) => a + b, 0),
    labTotal: Object.values(LABS_DONE).reduce((a, l) => a + l.total, 0),
    mastered: Object.values(s.leitner).filter((c) => c.box === BOXES).length,
  };
}
