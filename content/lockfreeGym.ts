import type { Pool } from "./pools";
import { LOCKFREE_BOSS, LOCKFREE_EXTRA } from "./lockfreeQuestions";
import { LOCKFREE_GENERATORS } from "./lockfreeGenerators";
import { LOCKFREE_LESSONS } from "./lockfreeLessons";
import { LOCKFREE_BUGSPOT, LOCKFREE_FILL } from "./lockfreeSnippets";

/**
 * Gym 11, "Memory model and lock-free". Not yet registered in `GYMS`/`POOLS`
 * (box 9.2c wires it, after the boss art of 9.2b). This module holds its
 * pool, lessons and code snippets.
 */
export const LOCKFREE_GYM_ID = "lockfree";
export const LOCKFREE_TOPICS = ["Memory ordering", "Cache coherence and false sharing", "CAS and ABA", "RCU and hazard pointers", "Futex"];

export const LOCKFREE_POOL: Pool = { authored: [...LOCKFREE_BOSS, ...LOCKFREE_EXTRA, ...LOCKFREE_BUGSPOT, ...LOCKFREE_FILL], generators: LOCKFREE_GENERATORS };
export { LOCKFREE_BOSS, LOCKFREE_EXTRA, LOCKFREE_LESSONS, LOCKFREE_BUGSPOT, LOCKFREE_FILL };
