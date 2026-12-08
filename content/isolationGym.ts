import type { Pool } from "./pools";
import { ISOLATION_BOSS, ISOLATION_EXTRA } from "./isolationQuestions";
import { ISOLATION_GENERATORS } from "./isolationGenerators";
import { ISOLATION_LESSONS } from "./isolationLessons";

/**
 * Gym 12, "Isolation and OS security". Not yet registered in `GYMS`/`POOLS`
 * (box 9.3c wires it, after the boss art of 9.3b). This module holds its pool
 * and lessons.
 */
export const ISOLATION_GYM_ID = "isolation";
export const ISOLATION_TOPICS = ["seccomp", "Capabilities", "Namespaces and container escapes", "Meltdown, Spectre and KASLR", "MAC, secure boot and the TPM"];

export const ISOLATION_POOL: Pool = { authored: [...ISOLATION_BOSS, ...ISOLATION_EXTRA], generators: ISOLATION_GENERATORS };
export { ISOLATION_BOSS, ISOLATION_EXTRA, ISOLATION_LESSONS };
