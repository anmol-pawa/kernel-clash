import type { Gym } from "./gyms";
import type { Pool } from "./pools";
import { LINUX_BOSS, LINUX_EXTRA } from "./linuxQuestions";
import { LINUX_GENERATORS } from "./linuxGenerators";
import { LINUX_LESSONS } from "./linuxLessons";

/**
 * Gym 10, "Modern Linux internals". The data is complete (lessons, boss
 * questions, pool, generators) but is not yet in `GYMS` / `POOLS` / `LESSONS`:
 * the map, gate flow, boss art and the hard-coded "nine gyms" counts are
 * handled together in boxes 9.1b and 9.1c.
 */
export const LINUX_GYM: Gym = {
  id: "linux",
  n: 10,
  name: "Ringwind Gym",
  chapter: "Modern Linux internals",
  type: "io",
  topics: ["Page cache and mmap", "Reclaim and the OOM killer", "NUMA and huge pages", "eBPF and sched_ext", "epoll and io_uring"],
  boss: { name: "Ringwyrm", blurb: "A wyrm coiled in two shared rings: it submits a hundred requests in one breath, and the answers come back out of order." },
  badge: "Ring Badge",
  ramp: ["#0e4a5c", "#1a7a94", "#38b4d2", "#9ae6f5"],
};

export const LINUX_POOL: Pool = { authored: [...LINUX_BOSS, ...LINUX_EXTRA], generators: LINUX_GENERATORS };
export { LINUX_BOSS, LINUX_EXTRA, LINUX_LESSONS };
