/**
 * Readiness: how interview-ready the player is, per gym topic, from what the
 * save already knows (Leitner boxes, lesson quick checks, badges). Pure: the
 * caller passes facts about each topic and the player's progress.
 *
 *   memory  = how well the cards you have seen are remembered (box 1 = 0, box 5 = 1)
 *   reach   = how much of a sample of the topic you have seen (capped at REACH_CARDS)
 *   score   = 50% memory x reach + 30% lessons passed + 20% badge
 */
import { BOXES, type Deck } from "./leitner";

export const REACH_CARDS = 20;
export const W_RECALL = 0.5;
export const W_LESSONS = 0.3;
export const W_BADGE = 0.2;

export interface TopicFacts {
  id: string;
  name: string;
  /** Leitner card keys that belong to this topic */
  cardKeys: readonly string[];
  /** lesson ids of the topic, in reading order */
  lessonIds: readonly string[];
  /** lab pages that practise the topic, e.g. "/lab/sched" */
  labs: readonly { href: string; name: string }[];
}

export interface Progress {
  deck: Deck;
  lessons: readonly string[];
  badges: readonly string[];
  now: number;
}

export type Level = "new" | "shaky" | "building" | "ready";

export interface TopicReadiness {
  id: string;
  name: string;
  /** 0..100 */
  score: number;
  level: Level;
  seen: number;
  shaky: number;
  due: number;
  lessonsDone: number;
  lessonsTotal: number;
  badge: boolean;
  nextLesson: string | null;
}

export type StepKind = "lesson" | "review" | "battle" | "lab";
export interface PlanStep {
  kind: StepKind;
  href: string;
  label: string;
}
export interface PlanItem {
  topic: TopicReadiness;
  steps: PlanStep[];
}

export const levelOf = (score: number, active: boolean): Level => (!active ? "new" : score < 35 ? "shaky" : score < 65 ? "building" : "ready");

export function topicReadiness(t: TopicFacts, p: Progress, gymId: string = t.id): TopicReadiness {
  let seen = 0;
  let shaky = 0;
  let due = 0;
  let strength = 0;
  for (const k of t.cardKeys) {
    const c = p.deck[k];
    if (!c) continue;
    seen++;
    strength += (c.box - 1) / (BOXES - 1);
    if (c.box === 1) shaky++;
    if (c.due <= p.now) due++;
  }
  const lessonsDone = t.lessonIds.filter((l) => p.lessons.includes(l)).length;
  const badge = p.badges.includes(gymId);
  const memory = seen ? strength / seen : 0;
  const reach = Math.min(1, seen / REACH_CARDS);
  const lessonFrac = t.lessonIds.length ? lessonsDone / t.lessonIds.length : 0;
  const score = Math.round(100 * (W_RECALL * memory * reach + W_LESSONS * lessonFrac + W_BADGE * (badge ? 1 : 0)));
  const active = seen > 0 || lessonsDone > 0 || badge;
  return { id: t.id, name: t.name, score, level: levelOf(score, active), seen, shaky, due, lessonsDone, lessonsTotal: t.lessonIds.length, badge, nextLesson: t.lessonIds.find((l) => !p.lessons.includes(l)) ?? null };
}

/** The overall score: the plain mean of the topic scores. */
export const overallScore = (rs: readonly TopicReadiness[]) => (rs.length ? Math.round(rs.reduce((a, r) => a + r.score, 0) / rs.length) : 0);

/**
 * The weakest topics first (lowest score; ties by map order), each with the
 * steps that help most: unread lesson, then due/shaky cards, then a lab, then a battle.
 */
export function weakAreaPlan(topics: readonly TopicFacts[], rs: readonly TopicReadiness[], max = 4): PlanItem[] {
  return rs
    .map((topic, i) => ({ topic, i }))
    .filter(({ topic }) => topic.level !== "ready")
    .sort((a, b) => a.topic.score - b.topic.score || a.i - b.i)
    .slice(0, max)
    .map(({ topic }) => {
      const facts = topics.find((t) => t.id === topic.id)!;
      const steps: PlanStep[] = [];
      if (topic.nextLesson) steps.push({ kind: "lesson", href: `/learn/${topic.id}`, label: "Read the next lesson" });
      if (topic.due > 0 || topic.shaky > 0) steps.push({ kind: "review", href: "/review", label: `Review ${topic.due > 0 ? `${topic.due} due` : `${topic.shaky} shaky`} card${(topic.due > 0 ? topic.due : topic.shaky) === 1 ? "" : "s"}` });
      if (facts.labs[0]) steps.push({ kind: "lab", href: facts.labs[0].href, label: `Practise in the ${facts.labs[0].name} lab` });
      steps.push({ kind: "battle", href: `/gym/${topic.id}`, label: topic.badge ? "Rematch the gym" : "Challenge the gym" });
      return { topic, steps };
    });
}
