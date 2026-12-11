import type { McqQ } from "./question";

/**
 * Interview follow-up chains: a real interviewer keeps digging ("what is a
 * mutex?" -> "what happens under contention?" -> "how does futex avoid the
 * syscall?"). Each link is one multiple-choice question. A wrong answer shows
 * a hint, and the NEXT link is then asked in its gentler form (`soft`), so a
 * slip lowers the difficulty instead of ending the chain.
 */
export interface ChainLink {
  /** the question at full interview depth */
  q: McqQ;
  /** gentler version of the same link, asked after the previous link was missed */
  soft?: McqQ;
  /** one nudge shown after a wrong answer (never gives the answer away) */
  hint: string;
}

export interface Chain {
  id: string;
  title: string;
  /** the opening line an interviewer would say */
  opener: string;
  links: readonly ChainLink[];
}

/** One answered link: which form was asked and whether it was right. */
export interface ChainStep {
  soft: boolean;
  correct: boolean;
}

/** The question to ask at link `index`, given what has been answered so far. */
export function nextQuestion(chain: Chain, steps: readonly ChainStep[]): McqQ | null {
  const i = steps.length;
  if (i >= chain.links.length) return null;
  const link = chain.links[i];
  const missed = i > 0 && !steps[i - 1].correct;
  return missed && link.soft ? link.soft : link.q;
}

export interface ChainResult {
  /** links answered right */
  correct: number;
  /** links answered right in their full-depth form (the ones that count as "deep") */
  deep: number;
  /** points: 2 for a deep right answer, 1 for a right answer to the gentler form */
  points: number;
  max: number;
  /** longest unbroken run of right answers */
  streak: number;
}

export function chainResult(chain: Chain, steps: readonly ChainStep[]): ChainResult {
  let correct = 0;
  let deep = 0;
  let points = 0;
  let streak = 0;
  let run = 0;
  for (const s of steps) {
    if (s.correct) {
      correct++;
      run++;
      streak = Math.max(streak, run);
      if (s.soft) points += 1;
      else {
        deep++;
        points += 2;
      }
    } else run = 0;
  }
  return { correct, deep, points, max: chain.links.length * 2, streak };
}

export const chainVerdict = (r: ChainResult): string =>
  r.deep === r.max / 2 ? "Strong hire: you held every follow-up" : r.points >= r.max * 0.6 ? "Solid: a few follow-ups need work" : "Study the hints and try the chain again";
