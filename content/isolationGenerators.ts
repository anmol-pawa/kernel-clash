import type { Generator, NumericQ } from "@/game/engine/question";
import { avcAllowed, execCaps, expectedProbes, kaslrSlots, mapId, pcrOrderings, seccompRun, type AllowRule, type IdMapLine, type SeccompFilter } from "@/game/sim/isolation";
import { rng } from "@/lib/rng";

/**
 * Seeded problems for Gym 12 (as of December 2026). Answers come from
 * `game/sim/isolation.ts`; tests/isolationGym.test.ts re-solves each one
 * from its prompt text.
 */
const mv = (name: string, type: "sync" | "memory" | "process", power: number) => ({ name, type, power });

const SYSCALLS = ["read", "write", "openat", "close", "mmap", "futex", "epoll_wait", "clock_gettime", "ptrace", "mount", "execve", "socket"];

export const seccompGen: Generator = {
  id: "gen-iso-seccomp",
  topic: "seccomp filters",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x5ecc);
    const allow = r.shuffle(["read", "write", "openat", "close", "mmap", "futex", "epoll_wait", "clock_gettime"]).slice(0, r.int(4, 6)).sort();
    const bad = SYSCALLS.filter((s) => !allow.includes(s));
    const mode = r.next() < 0.5 ? "kill" : "errno";
    const len = r.int(6, 9);
    const trace: string[] = [];
    for (let i = 0; i < len; i++) trace.push(r.next() < 0.3 ? r.pick(bad) : r.pick(allow));
    trace[r.int(2, len - 1)] = r.pick(bad); // at least one violation
    const filters: SeccompFilter[] = [{ allow, otherwise: mode }];
    const res = seccompRun(filters, trace);
    const action = mode === "kill" ? "kills the process (SECCOMP_RET_KILL_PROCESS)" : "makes the call fail with EPERM (SECCOMP_RET_ERRNO) and the program carries on";
    const result = res.succeeded;
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `A seccomp filter allows only ${allow.join(", ")}; any other syscall ${action}. The program issues, in order: ${trace.join(", ")}. How many of these calls succeed?`,
      answer: result,
      unit: "calls",
      explain:
        mode === "kill"
          ? `Calls run until the first one outside the allowlist, which is call ${(res.killedAt ?? 0) + 1} (${trace[res.killedAt ?? 0]}). The ${result} before it succeed and the process is killed there, so nothing after it runs.`
          : `Each call outside the allowlist fails with EPERM but the program continues: ${res.failed} of the ${trace.length} calls fail, so ${result} succeed. An errno action lets a program degrade gracefully; a kill action is stricter.`,
      move: mv("Syscall Filter", "process", 34),
    };
  },
};

const CAPS = ["CAP_CHOWN", "CAP_KILL", "CAP_NET_BIND_SERVICE", "CAP_NET_RAW", "CAP_SYS_TIME", "CAP_SYS_PTRACE", "CAP_DAC_OVERRIDE"];

export const execCapsGen: Generator = {
  id: "gen-iso-execcaps",
  topic: "Capabilities across execve",
  make(seed): NumericQ {
    const r = rng(seed ^ 0xca95);
    const pick = (lo: number, hi: number) => r.shuffle(CAPS).slice(0, r.int(lo, hi)).sort();
    const proc = { inheritable: pick(0, 3), bounding: pick(3, 6) };
    const file = { permitted: pick(1, 4), inheritable: pick(0, 3), effective: true };
    const out = execCaps(proc, file);
    const fmt = (a: readonly string[]) => (a.length ? a.join(", ") : "(none)");
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `A non-root process with an empty ambient set runs a file whose capabilities are set. Process inheritable: ${fmt(proc.inheritable)}. Process bounding set: ${fmt(proc.bounding)}. File permitted: ${fmt(file.permitted)}. File inheritable: ${fmt(file.inheritable)}. Using P'(permitted) = (P(inheritable) & F(inheritable)) | (F(permitted) & P(bounding)), how many capabilities are in the new permitted set?`,
      answer: out.permitted.length,
      unit: "capabilities",
      explain: `Inheritable AND file-inheritable gives ${fmt(proc.inheritable.filter((c) => file.inheritable.includes(c)))}; file-permitted AND bounding gives ${fmt(file.permitted.filter((c) => proc.bounding.includes(c)))}. Their union is ${fmt(out.permitted)}: ${out.permitted.length}. The bounding set caps what a file can grant.`,
      move: mv("Cap Calc", "process", 36),
    };
  },
};

export const userNsGen: Generator = {
  id: "gen-iso-userns",
  topic: "User namespace id maps",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x75e7);
    const base = r.pick([100000, 200000, 524288]);
    const map: IdMapLine[] = [{ inside: 0, outside: base, count: r.pick([1, 1000, 65536]) }];
    if (map[0].count < 65536) map.push({ inside: map[0].count + 500, outside: base + r.pick([5000, 10000]), count: 1000 });
    const line = r.pick(map);
    const inside = line.inside + r.int(0, Math.min(line.count - 1, 900));
    const host = mapId(map, inside)!;
    const text = map.map((l) => `${l.inside} ${l.outside} ${l.count}`).join(" and ");
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `A container's user namespace has uid_map line${map.length > 1 ? "s" : ""} (inside, outside, count): ${text}. A process in the container runs as uid ${inside}. What uid does the host kernel see it as?`,
      answer: host,
      unit: "uid",
      explain: `The line starting at ${line.inside} maps inside ids to outside ids in order, so ${inside} becomes ${line.outside} + (${inside} - ${line.inside}) = ${host}. Container root is therefore an unprivileged id on the host, which limits the damage of an escape.`,
      move: mv("User Map", "process", 34),
    };
  },
};

export const kaslrGen: Generator = {
  id: "gen-iso-kaslr",
  topic: "KASLR slots and guessing",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x4a51);
    const range = r.pick([256, 512, 1024, 2048]);
    const align = r.pick([2, 4, 8, 16]);
    const slots = kaslrSlots(range, align);
    const asksExpect = r.next() < 0.5;
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: asksExpect
        ? `A kernel image is placed at a uniformly random ${align} MiB-aligned base inside a ${range} MiB window. An attacker can test one slot per probe, never repeating a slot. On average, how many probes until the base is found?`
        : `A kernel image is placed at a uniformly random ${align} MiB-aligned base inside a ${range} MiB window. How many possible base addresses (slots) are there?`,
      answer: asksExpect ? expectedProbes(slots) : slots,
      unit: asksExpect ? "probes" : "slots",
      tolerance: 0.01,
      explain: asksExpect
        ? `${range} / ${align} = ${slots} slots. Trying them without repeats, the secret is equally likely to be at any position, so the mean is (${slots} + 1) / 2 = ${expectedProbes(slots)}. Few slots means KASLR is a speed bump, not a wall, and an info leak defeats it outright.`
        : `The window holds ${range} / ${align} = ${slots} aligned positions. Coarse alignment and a small window leave little entropy, which is why a single kernel address leak is enough to break KASLR.`,
      move: mv("Slot Guess", "memory", 34),
    };
  },
};

export const pcrGen: Generator = {
  id: "gen-iso-pcr",
  topic: "TPM PCR extend order",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x9c2);
    const n = r.int(2, 6);
    const parts = ["firmware", "bootloader", "kernel", "initrd", "command line", "secure-boot keys"].slice(0, n);
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `A TPM PCR starts at zero and is extended with ${n} different measurements (${parts.join(", ")}) using PCR_new = Hash(PCR_old || measurement). If the order could be any permutation, how many different final PCR values are possible (assume no hash collisions)?`,
      answer: pcrOrderings(n),
      unit: "values",
      explain: `Extend is not commutative: the old value is hashed in first, so each order gives a different result, and ${n} distinct items have ${n}! = ${pcrOrderings(n)} orders. That is why a verifier compares a PCR against the one expected value for the exact boot sequence.`,
      move: mv("Measure Chain", "memory", 34),
    };
  },
};

const TYPES = ["web_t", "db_t", "tmp_t", "shadow_t", "log_t"];
export const avcGen: Generator = {
  id: "gen-iso-avc",
  topic: "SELinux type enforcement",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x5e11);
    const rules: AllowRule[] = [
      { source: "web_t", target: "log_t", cls: "file", perms: ["append"] },
      { source: "web_t", target: "tmp_t", cls: "file", perms: r.shuffle(["read", "write", "create"]).slice(0, 2).sort() },
      { source: "db_t", target: "db_t", cls: "file", perms: ["read", "write"] },
    ];
    const reqs: { s: string; t: string; p: string }[] = [];
    for (let i = 0; i < 5; i++) reqs.push({ s: r.pick(["web_t", "db_t"]), t: r.pick(TYPES), p: r.pick(["read", "write", "append", "create"]) });
    const allowed = reqs.filter((q) => avcAllowed(rules, q.s, q.t, "file", q.p)).length;
    const rt = rules.map((x) => `allow ${x.source} ${x.target}:file { ${x.perms.join(" ")} }`).join("; ");
    return {
      id: `${this.id}#${seed}`,
      kind: "numeric",
      prompt: `An enforcing SELinux policy contains only these rules: ${rt}. Count how many of these file requests succeed (ignore ordinary Unix permissions): ${reqs.map((q) => `${q.s} ${q.p} ${q.t}`).join("; ")}.`,
      answer: allowed,
      unit: "requests",
      explain: `SELinux is default deny: a request is allowed only if a rule names that exact source type, target type, class and permission. ${allowed} of the ${reqs.length} match a rule. A root-owned process in the wrong type is still denied, which is the point of mandatory access control.`,
      move: mv("Policy Check", "sync", 34),
    };
  },
};

export const ISOLATION_GENERATORS: Generator[] = [seccompGen, execCapsGen, userNsGen, kaslrGen, pcrGen, avcGen];
