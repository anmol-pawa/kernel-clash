/**
 * Each lab keeps its solved challenge ids under its own localStorage key.
 * This is the one list of those keys and of how many challenges each holds
 * (tests check the totals against the lab catalogs, so this stays light
 * enough to import from the save without pulling in the simulators).
 */
export const LABS_DONE = {
  sched: { key: "kernel-clash:sched-lab", total: 8 },
  alloc: { key: "kernel-clash:alloc-lab", total: 6 },
  vm: { key: "kernel-clash:vm-lab", total: 5 },
  conc: { key: "kc-conc-lab-v1", total: 8 },
  journal: { key: "kc-journal-lab-v1", total: 5 },
  shell: { key: "kc-shell-lab-v1", total: 4 },
  strace: { key: "kc-strace-lab-v1", total: 10 },
  perf: { key: "kc-perf-lab-v1", total: 10 },
} as const;

export type LabId = keyof typeof LABS_DONE;

/** Solved challenges per lab: distinct stored strings, capped at the lab's total. */
export function labsSolved(read: (key: string) => string | null = (k) => localStorage.getItem(k)): Record<LabId, number> {
  const out = {} as Record<LabId, number>;
  for (const [id, { key, total }] of Object.entries(LABS_DONE) as [LabId, { key: string; total: number }][]) {
    let n = 0;
    try {
      const v: unknown = JSON.parse(read(key) ?? "[]");
      if (Array.isArray(v)) n = new Set(v.filter((x) => typeof x === "string")).size;
    } catch {
      /* unreadable or blocked storage counts as nothing solved */
    }
    out[id] = Math.min(total, n);
  }
  return out;
}
