import type { Lesson } from "./lessons";
import { execCaps, kaslrSlots, mapId, pcrOrderings, seccompRun } from "@/game/sim/isolation";

/**
 * Gym 12 lessons: isolation and OS security (as of December 2026). Original
 * wording; facts follow seccomp(2), capabilities(7), user_namespaces(7), the
 * public Spectre/Meltdown disclosures and the TCG TPM PCR-extend rule. Every
 * quick check is re-solved in tests/isolationGym.test.ts. Registered in 9.3c.
 */
const MOVE = { name: "Recall", type: "process", power: 30 } as const;

const SECCOMP = seccompRun([{ allow: ["read", "write", "futex"], otherwise: "kill" }], ["read", "write", "futex", "mount", "read"]).succeeded;
const CAPS = execCaps({ inheritable: ["CAP_KILL"], bounding: ["CAP_NET_BIND_SERVICE", "CAP_CHOWN"] }, { permitted: ["CAP_NET_BIND_SERVICE", "CAP_NET_RAW"], inheritable: ["CAP_KILL"], effective: true }).permitted.length;
const UID = mapId([{ inside: 0, outside: 100000, count: 65536 }], 1000)!;
const SLOTS = kaslrSlots(1024, 2);
const PCR = pcrOrderings(4);

export const ISOLATION_LESSONS: Lesson[] = [
  {
    id: "iso-seccomp",
    gym: "isolation",
    title: "seccomp: shrinking the syscall surface",
    pages: [
      {
        heading: "A filter in front of the kernel",
        body: [
          "A process that is compromised can only hurt you through the system calls it can still make. `seccomp` in filter mode lets a process attach a small BPF program that looks at each syscall's number and its register arguments and returns an action: allow it, fail it with an errno, trap it, log it, or kill the thread or the whole process.",
          "Allowlists are the safe style: list the few calls the program needs and make everything else fatal. Browsers' renderers, container runtimes and systemd services all use it.",
        ],
      },
      {
        heading: "Rules of the road",
        body: [
          "To install a filter without privilege, a process first sets `no_new_privs` (`prctl(PR_SET_NO_NEW_PRIVS, 1)`); this also stops a later `exec` of a setuid program from gaining privilege. Filters are inherited by children, survive `execve` and cannot be removed. If several filters are stacked, the most restrictive result wins.",
          "A filter sees only the raw argument values. A pointer to a path string is just a number, and the memory behind it can change after the check, so seccomp cannot safely judge file names; that job belongs to an LSM or a mount namespace.",
        ],
      },
    ],
    check: {
      id: "lesson-iso-seccomp",
      kind: "numeric",
      prompt: "A filter allows read, write and futex and kills the process on any other call. The program issues read, write, futex, mount, read. How many calls succeed?",
      answer: SECCOMP,
      unit: "calls",
      explain: "The first three are allowed. mount is not on the list, so the process is killed there and the final read never runs: 3.",
      move: MOVE,
    },
  },
  {
    id: "iso-caps",
    gym: "isolation",
    title: "Capabilities: root in slices",
    pages: [
      {
        heading: "Splitting root",
        body: [
          "Traditional Unix has one superuser. Linux divides root's powers into capabilities such as `CAP_NET_BIND_SERVICE` (bind ports below 1024), `CAP_CHOWN`, `CAP_KILL`, `CAP_SYS_TIME`, `CAP_SYS_PTRACE` and `CAP_NET_RAW`. A service can hold the one it needs and nothing else.",
          "`CAP_SYS_ADMIN` is the catch-all: mount, many namespace operations, and dozens of other things. Granting it is close to granting root, so treat it as a red flag in container configs.",
        ],
      },
      {
        heading: "The five sets and execve",
        body: [
          "A thread has permitted, effective, inheritable, bounding and ambient sets. The kernel checks the effective set; permitted is the ceiling a thread may raise it to; the bounding set caps what an `exec` can ever grant. On `execve` of a file the new permitted set is (inheritable AND file-inheritable) OR (file-permitted AND bounding), plus ambient; effective is that set if the file's effective bit is on.",
          "Dropping capabilities from the bounding set before exec is how a container runtime keeps even a root process inside from regaining them.",
        ],
      },
    ],
    check: {
      id: "lesson-iso-caps",
      kind: "numeric",
      prompt: "A process has inheritable {CAP_KILL} and bounding {CAP_NET_BIND_SERVICE, CAP_CHOWN}. It runs a file with permitted {CAP_NET_BIND_SERVICE, CAP_NET_RAW} and inheritable {CAP_KILL} (effective bit on, ambient empty). How many capabilities end up in the new permitted set?",
      answer: CAPS,
      unit: "capabilities",
      explain: "Inheritable AND file-inheritable gives CAP_KILL. File-permitted AND bounding gives CAP_NET_BIND_SERVICE (CAP_NET_RAW is outside the bounding set). The union has 2 members.",
      move: MOVE,
    },
  },
  {
    id: "iso-ns",
    gym: "isolation",
    title: "Namespaces and container escapes",
    pages: [
      {
        heading: "One kernel, many views",
        body: [
          "A container is ordinary processes in new namespaces (pid, mount, network, UTS, IPC, cgroup, user, time) plus cgroup limits, dropped capabilities and a seccomp filter. There is no second kernel: every container shares the host's, so a kernel bug reachable from inside is a way out.",
          "A user namespace maps ids. A line `0 100000 65536` in `uid_map` makes uid 0 inside the host's uid 100000. Root in the container then has full capabilities over the container's own resources but is an unprivileged user on the host.",
        ],
        diagram: "namespaces",
      },
      {
        heading: "How containers get escaped",
        body: [
          "Most real escapes are configuration, not magic: a `--privileged` container (all capabilities, host devices visible), the Docker socket mounted inside (a way to ask the root daemon for a new privileged container), a host path mounted writable, or an added `CAP_SYS_ADMIN`. Kernel and runtime bugs also appear from time to time: a runc flaw in 2019 let a container overwrite the host runc binary, and the 2022 Dirty Pipe bug let any user overwrite read-only page-cache data.",
          "Defence in depth: run as a non-root user or in a user namespace, drop capabilities, keep the default seccomp profile, mount the root filesystem read-only, and for untrusted code add a stronger boundary such as a microVM or a user-space kernel like gVisor.",
        ],
      },
    ],
    check: {
      id: "lesson-iso-userns",
      kind: "numeric",
      prompt: "A container's uid_map is `0 100000 65536`. A process in it runs as uid 1000. What uid does the host see?",
      answer: UID,
      unit: "uid",
      explain: "Inside id 1000 is 1000 above the line's start (0), so the host id is 100000 + 1000 = 101000.",
      move: MOVE,
    },
  },
  {
    id: "iso-spec",
    gym: "isolation",
    title: "Meltdown, Spectre and KASLR",
    pages: [
      {
        heading: "Speculation leaves traces",
        body: [
          "CPUs run ahead of branches and loads they are not sure about. The results are thrown away if the guess was wrong, but the cache keeps a trace, and a program can time its own memory accesses to read it. These transient-execution attacks cross boundaries the architecture promised were safe.",
          "Meltdown (2018) let user code speculatively read kernel memory on affected CPUs. Linux answered with kernel page-table isolation (KPTI): user code runs on page tables that map almost none of the kernel, at the price of a page-table switch on each entry (cheaper with PCID). Newer CPUs fixed the flaw in hardware.",
        ],
      },
      {
        heading: "Spectre and address-space randomisation",
        body: [
          "Spectre variant 1 trains the branch predictor so a bounds check is skipped speculatively and an out-of-bounds value is encoded into the cache; the cures are masking indices (`array_index_nospec`) and barriers. Variant 2 poisons the indirect-branch predictor; cures are retpolines, hardware controls such as eIBRS, and flushing predictors between contexts (IBPB). `/sys/devices/system/cpu/vulnerabilities/` shows what a given machine reports.",
          "KASLR slides the kernel to a random aligned base at boot so exploits cannot hard-code addresses. It has few bits of entropy (a window of a few hundred slots) and any pointer leak reveals the base, so treat it as a speed bump, not a boundary.",
        ],
      },
    ],
    check: {
      id: "lesson-iso-kaslr",
      kind: "numeric",
      prompt: "A kernel image can be placed at any 2 MiB-aligned base inside a 1024 MiB window. How many possible bases are there?",
      answer: SLOTS,
      unit: "slots",
      explain: "1024 / 2 = 512 positions, about 9 bits of entropy: an attacker with a timing side channel can search that quickly.",
      move: MOVE,
    },
  },
  {
    id: "iso-trust",
    gym: "isolation",
    title: "MAC, secure boot and the TPM",
    pages: [
      {
        heading: "Mandatory access control",
        body: [
          "Ordinary Unix permissions are discretionary: owners decide, and root bypasses them. A Linux Security Module adds a mandatory layer that even root cannot talk its way past. SELinux labels every process and file with a type and allows only what policy names: `allow httpd_t httpd_log_t:file append`. Anything not allowed is denied.",
          "AppArmor reaches a similar goal differently: a per-program profile lists the file paths, capabilities and network access a program may use. Path rules are simpler to write; label rules follow a file when it is renamed or hard-linked.",
        ],
      },
      {
        heading: "Secure boot and measured boot",
        body: [
          "Secure Boot makes each stage check the next one's signature before running it: firmware checks the bootloader against its key database, the bootloader checks the kernel, and the kernel can require signed modules. A bad signature stops the chain.",
          "Measured boot instead records what ran. Each stage hashes the next into a TPM Platform Configuration Register with `extend`: new = hash(old || measurement). Software cannot set a PCR directly, and the order matters, so the final value commits to the whole sequence. A remote verifier checks a signed quote of the PCRs to decide whether to trust the machine (attestation).",
        ],
      },
    ],
    check: {
      id: "lesson-iso-pcr",
      kind: "numeric",
      prompt: "Four different measurements are extended into one PCR. In how many orders could they be extended, each giving a different final value (no hash collisions)?",
      answer: PCR,
      unit: "values",
      explain: "Extend is not commutative, so each permutation gives a different result: 4! = 24. A verifier therefore needs the exact boot sequence, not just the set of components.",
      move: MOVE,
    },
  },
];
