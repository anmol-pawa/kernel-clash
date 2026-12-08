/**
 * Isolation and OS-security models for Gym 12 (as of December 2026).
 * Small, pure models of: seccomp filter stacking and allowlists, execve
 * capability transformation, user-namespace id maps, KASLR slot arithmetic,
 * TPM PCR extend ordering and SELinux-style type enforcement.
 *
 * Facts follow capabilities(7) (the execve formula), seccomp(2) (the most
 * restrictive action across stacked filters wins), user_namespaces(7)
 * (`inside outside count` map lines) and the TPM PCR-extend rule
 * (new = H(old || measurement)), so a different order gives a different value.
 */

/* ---- seccomp ---- */

export type SeccompAction = "kill" | "errno" | "allow";
/** Lower number = more restrictive; the kernel picks the lowest across filters. */
const PRECEDENCE: Record<SeccompAction, number> = { kill: 0, errno: 1, allow: 2 };

export interface SeccompFilter {
  /** syscalls this filter lets through; everything else gets `otherwise` */
  allow: readonly string[];
  otherwise: SeccompAction;
}

/** The action for one syscall under a stack of filters: the most restrictive result wins. */
export function seccompVerdict(filters: readonly SeccompFilter[], syscall: string): SeccompAction {
  let best: SeccompAction = "allow";
  for (const f of filters) {
    const a: SeccompAction = f.allow.includes(syscall) ? "allow" : f.otherwise;
    if (PRECEDENCE[a] < PRECEDENCE[best]) best = a;
  }
  return best;
}

/** Run a syscall trace: errno'd calls fail but the process continues; a kill ends it. */
export function seccompRun(filters: readonly SeccompFilter[], trace: readonly string[]): { succeeded: number; failed: number; killedAt: number | null } {
  let succeeded = 0;
  let failed = 0;
  for (let i = 0; i < trace.length; i++) {
    const v = seccompVerdict(filters, trace[i]);
    if (v === "kill") return { succeeded, failed, killedAt: i };
    if (v === "errno") failed++;
    else succeeded++;
  }
  return { succeeded, failed, killedAt: null };
}

/* ---- capabilities ---- */

export interface FileCaps {
  permitted: readonly string[];
  inheritable: readonly string[];
  /** the file's effective bit */
  effective: boolean;
}
export interface ProcCaps {
  inheritable: readonly string[];
  bounding: readonly string[];
}

const inter = (a: readonly string[], b: readonly string[]) => a.filter((x) => b.includes(x));
const uniq = (a: readonly string[]) => [...new Set(a)].sort();

/**
 * Capabilities after execve of a file (ambient set empty), per capabilities(7):
 * P'(permitted) = (P(inh) & F(inh)) | (F(perm) & P(bounding));
 * P'(effective) = F(effective) ? P'(permitted) : empty.
 */
export function execCaps(proc: ProcCaps, file: FileCaps): { permitted: string[]; effective: string[] } {
  const permitted = uniq([...inter(proc.inheritable, file.inheritable), ...inter(file.permitted, proc.bounding)]);
  return { permitted, effective: file.effective ? permitted : [] };
}

/** The capability a privileged action needs (the common ones from capabilities(7)). */
export const CAP_FOR: Record<string, string> = {
  "bind port 80": "CAP_NET_BIND_SERVICE",
  "chown a file": "CAP_CHOWN",
  "mount a filesystem": "CAP_SYS_ADMIN",
  "kill another user's process": "CAP_KILL",
  "set the system clock": "CAP_SYS_TIME",
  "load a kernel module": "CAP_SYS_MODULE",
  "open a raw socket": "CAP_NET_RAW",
  "ptrace another user's process": "CAP_SYS_PTRACE",
};

/* ---- user namespaces ---- */

export interface IdMapLine {
  inside: number;
  outside: number;
  count: number;
}
/** Translate an id in the namespace to the parent id, or null if unmapped. */
export function mapId(map: readonly IdMapLine[], inside: number): number | null {
  for (const l of map) if (inside >= l.inside && inside < l.inside + l.count) return l.outside + (inside - l.inside);
  return null;
}

/* ---- KASLR ---- */

/** Distinct aligned base positions in a randomisation range (both in MiB). */
export const kaslrSlots = (rangeMiB: number, alignMiB: number): number => Math.floor(rangeMiB / alignMiB);
/** Expected probes to find a uniformly random slot by trying each once (no repeats): (n+1)/2. */
export const expectedProbes = (slots: number): number => (slots + 1) / 2;
/** Bits of entropy of a uniform choice among `slots` positions. */
export const entropyBits = (slots: number): number => Math.log2(slots);

/* ---- TPM measured boot ---- */

/** Distinct final PCR values when n different measurements are extended in every possible order. */
export function pcrOrderings(n: number): number {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

/**
 * Verified boot chain: each stage runs only if its signature verifies against
 * the previous stage's trust. Returns how many stages run (the chain stops at
 * the first bad signature).
 */
export function bootStagesRun(valid: readonly boolean[]): number {
  let n = 0;
  for (const ok of valid) {
    if (!ok) break;
    n++;
  }
  return n;
}

/* ---- type enforcement (SELinux style) ---- */

export interface AllowRule {
  source: string;
  target: string;
  cls: string;
  perms: readonly string[];
}
/** Default deny: an access is allowed only if some rule names the source type, target type, class and permission. */
export function avcAllowed(rules: readonly AllowRule[], source: string, target: string, cls: string, perm: string): boolean {
  return rules.some((r) => r.source === source && r.target === target && r.cls === cls && r.perms.includes(perm));
}
