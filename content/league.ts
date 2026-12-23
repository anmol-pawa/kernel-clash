/**
 * The League (ROADMAP 10.4): four elite bosses and a champion, opened once
 * all twelve gym badges are earned. Each fight is a run of phases (cards,
 * then a lab challenge, then a code-reading round). This file is pure data;
 * tests/league.test.ts checks every id it names against the real banks.
 */
export type PhaseKind = "cards" | "lab" | "code";

export interface LeaguePhase {
  kind: PhaseKind;
  /** cards: gym ids whose pools are drawn from */
  gyms?: string[];
  /** cards: how many cards are asked, and how many must be right */
  asked?: number;
  need?: number;
  /** lab: which lab and which challenge id inside it */
  lab?: "sched" | "vm" | "conc" | "journal";
  challenge?: string;
  /** code: bug-spot snippet id */
  snippet?: string;
}

export interface Elite {
  id: string;
  name: string;
  /** what the foe stands for */
  theme: string;
  blurb: string;
  phases: LeaguePhase[];
}

const cards = (gyms: string[], asked = 6, need = 4): LeaguePhase => ({ kind: "cards", gyms, asked, need });
const lab = (l: NonNullable<LeaguePhase["lab"]>, challenge: string): LeaguePhase => ({ kind: "lab", lab: l, challenge });
const code = (snippet: string): LeaguePhase => ({ kind: "code", snippet });

export const ELITES: Elite[] = [
  { id: "scheduler", name: "Elite of the Scheduler", theme: "Processes, scheduling, Linux internals", blurb: "Decides who runs next, and never explains why.", phases: [cards(["processes", "scheduling", "linux"]), lab("sched", "convoy"), code("bs-fork-fail")] },
  { id: "memory", name: "Elite of Memory", theme: "Allocation, paging, virtual memory", blurb: "Keeps every address you hold a polite fiction.", phases: [cards(["memory", "virtual"]), lab("vm", "vm-lru"), code("lfbs-rcu-free")] },
  { id: "concurrency", name: "Elite of Concurrency", theme: "Synchronisation, deadlock, lock-free", blurb: "Wins by making you wait on each other.", phases: [cards(["sync", "deadlocks", "lockfree"]), lab("conc", "lock-order"), code("lfbs-aba-pop")] },
  { id: "storage", name: "Elite of Storage", theme: "File systems, journaling, isolation", blurb: "Remembers everything, and fsyncs it eventually.", phases: [cards(["storage", "isolation", "basics"]), lab("journal", "j2"), code("bs-double-close")] },
];

export const CHAMPION: Elite = {
  id: "champion",
  name: "The Champion",
  theme: "Everything",
  blurb: "Asks the follow-up to your follow-up.",
  phases: [
    cards(["basics", "processes", "scheduling", "sync", "deadlocks", "memory"], 8, 6),
    code("bs-lock-order"),
    lab("conc", "lost-wakeup"),
    cards(["virtual", "storage", "interview", "linux", "lockfree", "isolation"], 8, 6),
    code("lfbs-relaxed-publish"),
  ],
};

export const ALL_FOES: Elite[] = [...ELITES, CHAMPION];

/** Foes whose fight is playable (art drawn, every phase wired); more land with 10.4f. */
export const FIGHTABLE: readonly string[] = ["scheduler", "memory", "concurrency", "storage"];

/** Ending scene, shown once the champion falls. Original wording. */
export const ENDING_LINES: string[] = [
  "The last answer lands. The Champion's console goes quiet.",
  "\"A good engineer asks what happens next,\" it says. \"You asked it twelve times.\"",
  "Twelve badges, four elites, one chair at the head of the table.",
  "Your kernel boots clean. The league is yours.",
];
