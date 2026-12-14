import { cardKey } from "@/game/engine/leitner";
import type { TopicFacts } from "@/game/engine/readiness";
import { GYMS } from "./gyms";
import { LESSONS } from "./lessons";
import { POOLS } from "./pools";

/** Which labs help with which gym topic (first one is suggested in the plan). */
const LABS: Record<string, { href: string; name: string }[]> = {
  basics: [{ href: "/lab/shell", name: "shell" }, { href: "/lab/strace", name: "strace" }],
  processes: [{ href: "/lab/shell", name: "shell" }, { href: "/lab/strace", name: "strace" }],
  scheduling: [{ href: "/lab/sched", name: "scheduler" }],
  sync: [{ href: "/lab/conc", name: "concurrency" }],
  deadlocks: [{ href: "/lab/conc", name: "concurrency" }],
  memory: [{ href: "/lab/alloc", name: "allocator" }],
  virtual: [{ href: "/lab/vm", name: "virtual memory" }],
  storage: [{ href: "/lab/fs", name: "file system" }, { href: "/lab/journal", name: "journal" }],
  interview: [{ href: "/lab/perf", name: "performance" }],
  linux: [{ href: "/lab/perf", name: "performance" }, { href: "/lab/strace", name: "strace" }],
  lockfree: [{ href: "/lab/conc", name: "concurrency" }],
  isolation: [{ href: "/lab/strace", name: "strace" }],
};

/** One readiness topic per gym: its pool's card keys, its lessons and its labs. */
export const READINESS_TOPICS: TopicFacts[] = GYMS.map((g) => ({
  id: g.id,
  name: g.chapter,
  cardKeys: [...new Set([...(POOLS[g.id]?.authored ?? []).map(cardKey), ...(POOLS[g.id]?.generators ?? []).map((x) => x.id)])],
  lessonIds: LESSONS.filter((l) => l.gym === g.id).map((l) => l.id),
  labs: LABS[g.id] ?? [],
}));
