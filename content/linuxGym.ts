import { GYMS } from "./gyms";
import type { Pool } from "./pools";
import { LINUX_BOSS, LINUX_EXTRA } from "./linuxQuestions";
import { LINUX_GENERATORS } from "./linuxGenerators";
import { LINUX_LESSONS } from "./linuxLessons";

/** Gym 10, "Modern Linux internals": its entry lives in `GYMS`; this module holds its question pool and lessons. */
export const LINUX_GYM = GYMS.find((g) => g.id === "linux")!;

export const LINUX_POOL: Pool = { authored: [...LINUX_BOSS, ...LINUX_EXTRA], generators: LINUX_GENERATORS };
export { LINUX_BOSS, LINUX_EXTRA, LINUX_LESSONS };
