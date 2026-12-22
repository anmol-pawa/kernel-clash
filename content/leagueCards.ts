import type { Deck } from "@/game/engine/leitner";
import type { Question } from "@/game/engine/question";
import { BUGSPOT_QUESTIONS } from "./bugspotQuestions";
import type { LeaguePhase } from "./league";
import { LOCKFREE_BUGSPOT } from "./lockfreeSnippets";
import { gymBattleQuestions } from "./pools";

/** The questions for a League cards phase: taken from each named gym's pool in turn. */
export function leagueCards(phase: LeaguePhase, seed: number, deck: Deck, now: number): Question[] {
  const asked = phase.asked ?? 6;
  const hands = (phase.gyms ?? []).map((g, i) => gymBattleQuestions(g, seed + i, deck, now, asked));
  const out: Question[] = [];
  const seen = new Set<string>();
  for (let n = 0; n < asked && out.length < asked; n++)
    for (const hand of hands) {
      const q = hand[n];
      if (!q || seen.has(q.id) || out.length >= asked) continue;
      seen.add(q.id);
      out.push(q);
    }
  return out;
}

/** The snippet a League code phase names, from either bug-spot bank. */
export const leagueSnippet = (id: string) => [...BUGSPOT_QUESTIONS, ...LOCKFREE_BUGSPOT].find((q) => q.id === id);
