import { describe, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { ISOLATION_BOSS, ISOLATION_EXTRA, ISOLATION_GYM_ID, ISOLATION_LESSONS, ISOLATION_POOL, ISOLATION_TOPICS } from "@/content/isolationGym";
import { ISOLATION_GENERATORS } from "@/content/isolationGenerators";
import { POOLS } from "@/content/pools";
import { GYM_QUESTIONS } from "@/content/gymQuestions";
import { grade, kindOf, questionProblems, type McqQ, type MultiQ, type NumericQ, type OrderQ, type Question } from "@/game/engine/question";
import { MOVE_TYPES } from "@/game/engine/types";
import { avcAllowed, bootStagesRun, entropyBits, execCaps, expectedProbes, kaslrSlots, mapId, pcrOrderings, seccompRun, seccompVerdict } from "@/game/sim/isolation";

describe("isolation simulators", () => {
  it("seccomp: most restrictive filter wins and a kill stops the trace", () => {
    const a = { allow: ["read", "write"], otherwise: "kill" as const };
    const b = { allow: ["read", "write", "mount"], otherwise: "errno" as const };
    expect(seccompVerdict([a], "mount")).toBe("kill");
    expect(seccompVerdict([b], "mount")).toBe("allow");
    expect(seccompVerdict([b], "ptrace")).toBe("errno");
    expect(seccompVerdict([a, b], "mount")).toBe("kill");
    expect(seccompVerdict([a, b], "read")).toBe("allow");
    expect(seccompVerdict([], "anything")).toBe("allow");
    expect(seccompRun([a], ["read", "mount", "read"])).toEqual({ succeeded: 1, failed: 0, killedAt: 1 });
    expect(seccompRun([b], ["read", "ptrace", "write"])).toEqual({ succeeded: 2, failed: 1, killedAt: null });
  });
  it("execve capability formula from capabilities(7)", () => {
    // a file with permitted+effective caps run by a process with the full bounding set
    const all = ["CAP_NET_BIND_SERVICE", "CAP_CHOWN", "CAP_KILL"];
    expect(execCaps({ inheritable: [], bounding: all }, { permitted: ["CAP_NET_BIND_SERVICE"], inheritable: [], effective: true })).toEqual({ permitted: ["CAP_NET_BIND_SERVICE"], effective: ["CAP_NET_BIND_SERVICE"] });
    // the bounding set removes file-permitted capabilities
    expect(execCaps({ inheritable: [], bounding: [] }, { permitted: ["CAP_CHOWN"], inheritable: [], effective: true }).permitted).toEqual([]);
    // inheritable path needs both sides
    expect(execCaps({ inheritable: ["CAP_KILL"], bounding: [] }, { permitted: [], inheritable: ["CAP_KILL"], effective: false })).toEqual({ permitted: ["CAP_KILL"], effective: [] });
    expect(execCaps({ inheritable: ["CAP_KILL"], bounding: all }, { permitted: [], inheritable: [], effective: true }).permitted).toEqual([]);
  });
  it("uid maps: in-range ids translate, others are unmapped", () => {
    const m = [{ inside: 0, outside: 100000, count: 65536 }];
    expect(mapId(m, 0)).toBe(100000);
    expect(mapId(m, 65535)).toBe(165535);
    expect(mapId(m, 65536)).toBeNull();
    expect(mapId([...m, { inside: 70000, outside: 5, count: 1 }], 70000)).toBe(5);
  });
  it("KASLR arithmetic", () => {
    expect(kaslrSlots(1024, 2)).toBe(512);
    expect(entropyBits(512)).toBe(9);
    expect(expectedProbes(512)).toBe(256.5);
    expect(expectedProbes(1)).toBe(1);
  });
  it("PCR orderings are factorials; a verified chain stops at the first bad stage", () => {
    expect([1, 2, 3, 4, 5, 6].map(pcrOrderings)).toEqual([1, 2, 6, 24, 120, 720]);
    expect(bootStagesRun([true, true, false, true])).toBe(2);
    expect(bootStagesRun([])).toBe(0);
    expect(bootStagesRun([true, true])).toBe(2);
  });
  it("type enforcement is default deny and exact", () => {
    const rules = [{ source: "web_t", target: "log_t", cls: "file", perms: ["append"] }];
    expect(avcAllowed(rules, "web_t", "log_t", "file", "append")).toBe(true);
    expect(avcAllowed(rules, "web_t", "log_t", "file", "write")).toBe(false);
    expect(avcAllowed(rules, "db_t", "log_t", "file", "append")).toBe(false);
    expect(avcAllowed(rules, "web_t", "log_t", "dir", "append")).toBe(false);
  });
});

/** Independent answer key for the authored questions. */
const KEY: Record<string, string | string[] | number> = {
  "iso-seccomp-nnp": "Set no_new_privs with prctl(PR_SET_NO_NEW_PRIVS, 1)",
  "iso-caps-bind": "Grant only CAP_NET_BIND_SERVICE (or lower net.ipv4.ip_unprivileged_port_start)",
  "iso-shared-kernel": "Containers share the host kernel, so a kernel vulnerability reachable from inside can break isolation",
  "iso-kpti": "Keeps almost all kernel memory out of the page tables in use while user code runs",
  "iso-mac-root": "It is denied: SELinux is default-deny on types, even for root",
  "iso-secure-vs-measured": "Secure Boot refuses to run unsigned boot components; measured boot records hashes in the TPM for later attestation",
  "iso-seccomp-toctou": "The path is passed as a pointer; the filter sees only the pointer value, and the memory can change after the check",
  "iso-apparmor-path": "By path-based rules in a per-program profile",
  "iso-spectre-v1": "A mispredicted bounds check: the CPU speculatively reads out of bounds and leaves a trace in the cache",
  "iso-docker-sock": "Control of the host's Docker daemon, which usually runs as root, so effectively root on the host",
  "iso-nnp-setuid": "It runs without gaining the setuid privilege",
  "iso-harden-multi": ["Drop capabilities the workload does not need", "Run as a non-root user or inside a user namespace", "Mount the root filesystem read-only"],
  "iso-escape-multi": ["Running with --privileged", "Mounting the Docker socket inside", "Adding CAP_SYS_ADMIN"],
  "iso-spec-mitig": ["Kernel page-table isolation", "Retpolines for indirect branches", "Masking array indices after bounds checks (array_index_nospec)"],
  "iso-pcr-facts": ["Software can only extend a PCR, not write an arbitrary value", "Extending the same measurements in a different order gives a different value"],
  "iso-num-slots": 128, // 2048 / 16
  "iso-num-pcr": 6, // 3!
  "iso-num-boot": 2, // stages 1 and 2 only
};
const ENDS: Record<string, [string, string]> = {
  "iso-order-seccomp": ["Set no_new_privs with prctl", "The kernel applies the filter's action, for example killing the process"],
  "iso-order-boot": ["Firmware verifies the bootloader's signature against its key database", "User space starts"],
  "iso-order-userns": ["Create a new user namespace with CLONE_NEWUSER", "pivot_root into the container's filesystem and exec its init"],
};

describe("Gym 12 pool", () => {
  const all: Question[] = [...ISOLATION_BOSS, ...ISOLATION_EXTRA];

  it("has six boss questions, 21 cards of four kinds and six generators", () => {
    expect(ISOLATION_BOSS).toHaveLength(6);
    expect(all).toHaveLength(21);
    expect(new Set(all.map(kindOf))).toEqual(new Set(["mcq", "multi", "numeric", "order"]));
    expect(ISOLATION_GENERATORS).toHaveLength(6);
    expect(ISOLATION_POOL.authored).toHaveLength(21);
    const ids = ISOLATION_POOL.authored.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("is well-formed, uses known move types, and reuses no ids from other pools", () => {
    const elsewhere = new Set([
      ...Object.entries(GYM_QUESTIONS).filter(([k]) => k !== ISOLATION_GYM_ID).flatMap(([, qs]) => qs.map((q) => q.id)),
      ...Object.entries(POOLS).filter(([k]) => k !== ISOLATION_GYM_ID).flatMap(([, p]) => p.authored.map((q) => q.id)),
    ]);
    for (const q of ISOLATION_POOL.authored) {
      expect(questionProblems(q), q.id).toEqual([]);
      expect(MOVE_TYPES).toContain(q.move.type);
      expect(q.explain.length, q.id).toBeGreaterThan(40);
      expect(elsewhere.has(q.id), q.id).toBe(false);
    }
  });

  it("matches the independent answer key and grades right and wrong", () => {
    expect(Object.keys(KEY).concat(Object.keys(ENDS)).sort()).toEqual(all.map((q) => q.id).sort());
    for (const q of all) {
      const k = KEY[q.id];
      switch (kindOf(q)) {
        case "multi": {
          const m = q as MultiQ;
          expect(m.answers.map((i) => m.options[i]).sort(), q.id).toEqual([...(k as string[])].sort());
          expect(grade(m, { kind: "multi", choices: m.answers })).toBe(true);
          expect(grade(m, { kind: "multi", choices: m.answers.slice(1) })).toBe(false);
          break;
        }
        case "numeric": {
          const n = q as NumericQ;
          expect(n.answer, q.id).toBe(k);
          expect(grade(n, { kind: "numeric", value: String(k) })).toBe(true);
          expect(grade(n, { kind: "numeric", value: String((k as number) + 7) })).toBe(false);
          break;
        }
        case "order": {
          const o = q as OrderQ;
          expect([o.steps[0], o.steps[o.steps.length - 1]], q.id).toEqual(ENDS[q.id]);
          break;
        }
        default: {
          const m = q as McqQ;
          expect(m.options[m.answer], q.id).toBe(k);
          expect(grade(m, { kind: "mcq", choice: m.answer })).toBe(true);
          expect(grade(m, { kind: "mcq", choice: (m.answer + 1) % m.options.length })).toBe(false);
        }
      }
    }
  });

  it("spreads the keyed MCQ answers over all four positions", () => {
    const slots = new Set(all.filter((q) => kindOf(q) === "mcq").map((q) => (q as McqQ).answer));
    expect(slots.size).toBe(4);
  });
});

describe("Gym 12 generators", () => {
  const seeds = Array.from({ length: 80 }, (_, i) => i * 7919 + 3);
  const gen = (id: string) => ISOLATION_GENERATORS.find((g) => g.id === id)!;
  const list = (s: string) => s.split(", ").map((x) => x.trim());

  it("are deterministic, well-formed and named gen-iso-*", () => {
    for (const g of ISOLATION_GENERATORS) {
      expect(g.id).toMatch(/^gen-iso-/);
      for (const s of seeds) {
        const a = g.make(s);
        expect(a).toEqual(g.make(s));
        expect(a.id).toBe(`${g.id}#${s}`);
        expect(questionProblems(a), `${g.id}#${s}`).toEqual([]);
        expect(a.explain.length).toBeGreaterThan(40);
      }
    }
    expect(new Set(ISOLATION_GENERATORS.map((g) => g.id)).size).toBe(ISOLATION_GENERATORS.length);
  });

  it("seccomp problems: re-run the trace from the prompt", () => {
    const modes = new Set<string>();
    for (const s of seeds) {
      const q = gen("gen-iso-seccomp").make(s) as NumericQ;
      const allow = list(q.prompt.match(/allows only (.*?); any other/)![1]);
      const trace = list(q.prompt.match(/in order: (.*?)\. How many/)![1]);
      const kill = q.prompt.includes("kills the process");
      modes.add(kill ? "kill" : "errno");
      let n = 0;
      for (const c of trace) {
        if (allow.includes(c)) n++;
        else if (kill) break;
      }
      expect(q.answer, q.prompt).toBe(n);
      expect(trace.some((c) => !allow.includes(c))).toBe(true);
    }
    expect(modes.size).toBe(2);
  });

  it("capability problems: independent set algebra", () => {
    for (const s of seeds) {
      const q = gen("gen-iso-execcaps").make(s) as NumericQ;
      const get = (label: string) => {
        const m = q.prompt.match(new RegExp(`${label}: (.*?)\\.( |$)`))![1];
        return m === "(none)" ? [] : list(m);
      };
      const pi = get("Process inheritable");
      const bound = get("Process bounding set");
      const fp = get("File permitted");
      const fi = get("File inheritable");
      const out = new Set<string>();
      for (const c of pi) if (fi.includes(c)) out.add(c);
      for (const c of fp) if (bound.includes(c)) out.add(c);
      expect(q.answer, q.prompt).toBe(out.size);
    }
  });

  it("user-namespace problems: offset within the matching line", () => {
    for (const s of seeds) {
      const q = gen("gen-iso-userns").make(s) as NumericQ;
      const lines = [...q.prompt.matchAll(/(\d+) (\d+) (\d+)/g)].map((m) => ({ a: +m[1], b: +m[2], c: +m[3] }));
      const uid = Number(q.prompt.match(/runs as uid (\d+)/)![1]);
      const hit = lines.find((l) => uid >= l.a && uid < l.a + l.c)!;
      expect(q.answer, q.prompt).toBe(hit.b + uid - hit.a);
    }
  });

  it("KASLR problems: slots, and (n+1)/2 expected probes; both variants appear", () => {
    const seen = new Set<string>();
    for (const s of seeds) {
      const q = gen("gen-iso-kaslr").make(s) as NumericQ;
      const align = Number(q.prompt.match(/(\d+) MiB-aligned/)![1]);
      const range = Number(q.prompt.match(/inside a (\d+) MiB/)![1]);
      const slots = range / align;
      const probes = q.prompt.includes("how many probes");
      seen.add(probes ? "p" : "s");
      expect(q.answer).toBe(probes ? (slots + 1) / 2 : slots);
    }
    expect(seen.size).toBe(2);
  });

  it("PCR problems are n!", () => {
    for (const s of seeds) {
      const q = gen("gen-iso-pcr").make(s) as NumericQ;
      const n = Number(q.prompt.match(/extended with (\d+) different/)![1]);
      let f = 1;
      for (let i = 2; i <= n; i++) f *= i;
      expect(q.answer).toBe(f);
    }
  });

  it("type-enforcement problems: count requests that match a rule exactly", () => {
    for (const s of seeds) {
      const q = gen("gen-iso-avc").make(s) as NumericQ;
      const rules = [...q.prompt.matchAll(/allow (\w+) (\w+):file \{ ([a-z ]+) \}/g)].map((m) => ({ s: m[1], t: m[2], p: m[3].split(" ") }));
      const reqs = q.prompt.match(/succeed \(ignore ordinary Unix permissions\): (.*)\.$/)![1].split("; ");
      const n = reqs.filter((r) => {
        const [src, perm, tgt] = r.split(" ");
        return rules.some((x) => x.s === src && x.t === tgt && x.p.includes(perm));
      }).length;
      expect(reqs).toHaveLength(5);
      expect(q.answer, q.prompt).toBe(n);
    }
  });
});

describe("Gym 12 lessons", () => {
  it("are five, have text, closed code spans, valid checks and unique ids", () => {
    expect(ISOLATION_LESSONS).toHaveLength(ISOLATION_TOPICS.length);
    const existing = new Set(LESSONS.filter((l) => l.gym !== ISOLATION_GYM_ID).flatMap((l) => [l.id, l.check.id]));
    for (const l of ISOLATION_LESSONS) {
      expect(l.gym).toBe(ISOLATION_GYM_ID);
      expect(existing.has(l.id), l.id).toBe(false);
      expect(existing.has(l.check.id), l.check.id).toBe(false);
      expect(l.pages.length).toBeGreaterThanOrEqual(2);
      for (const p of l.pages) {
        expect(p.heading.trim()).not.toBe("");
        for (const t of p.body) expect(t.split("`").length % 2).toBe(1);
      }
      expect(questionProblems(l.check), l.id).toEqual([]);
    }
    expect(ISOLATION_LESSONS.map((l) => l.id)).toEqual(["iso-seccomp", "iso-caps", "iso-ns", "iso-spec", "iso-trust"]);
  });

  it("have hand-checked quick-check answers", () => {
    const n = (id: string) => (ISOLATION_LESSONS.find((l) => l.id === id)!.check as NumericQ).answer;
    expect(n("iso-seccomp")).toBe(3); // read, write, futex, then killed at mount
    expect(n("iso-caps")).toBe(2); // CAP_KILL + CAP_NET_BIND_SERVICE
    expect(n("iso-ns")).toBe(101000);
    expect(n("iso-spec")).toBe(512);
    expect(n("iso-trust")).toBe(24);
  });
});
