import type { Mcq } from "./demo";
import type { Question } from "@/game/engine/question";
import type { MoveType } from "@/game/engine/types";
import { bootStagesRun, kaslrSlots, pcrOrderings } from "@/game/sim/isolation";

/**
 * Gym 12, "Isolation and OS security": six boss questions plus the authored
 * pool (as of December 2026). Keys are re-checked independently in
 * tests/isolationGym.test.ts; numbers come from `game/sim/isolation.ts`.
 */
const mv = (name: string, type: MoveType, power: number) => ({ name, type, power });

export const ISOLATION_BOSS: Mcq[] = [
  {
    id: "iso-seccomp-nnp",
    prompt: "An unprivileged process wants to install a seccomp filter on itself. What must it do first?",
    options: ["Become root with sudo", "Set no_new_privs with prctl(PR_SET_NO_NEW_PRIVS, 1)", "Mount a new /proc", "Load a kernel module"],
    answer: 1,
    explain: "Without CAP_SYS_ADMIN, the kernel only accepts a filter from a thread that has set no_new_privs. That also stops the filtered program from regaining privilege through a setuid binary, which would otherwise let it escape its own sandbox.",
    move: mv("Filter Lock", "process", 38),
  },
  {
    id: "iso-caps-bind",
    prompt: "A web server must listen on port 443 but should not run as root. What is the least-privilege way to allow that?",
    options: ["Give it CAP_SYS_ADMIN", "Make the binary setuid root", "Grant only CAP_NET_BIND_SERVICE (or lower net.ipv4.ip_unprivileged_port_start)", "Run it as root and drop privileges later in the shell"],
    answer: 2,
    explain: "Binding a port below 1024 needs only CAP_NET_BIND_SERVICE. CAP_SYS_ADMIN and setuid root hand over far more than the job requires, so a bug in the server becomes far more costly.",
    move: mv("Least Privilege", "process", 38),
  },
  {
    id: "iso-shared-kernel",
    prompt: "Which statement about containers and the host kernel is correct?",
    options: ["Containers share the host kernel, so a kernel vulnerability reachable from inside can break isolation", "Each container boots its own kernel", "Namespaces encrypt a container's memory", "Containers cannot be affected by kernel bugs because they use cgroups"],
    answer: 0,
    explain: "A container is processes in namespaces on the same kernel. That is why it starts in milliseconds, and also why its isolation is only as strong as the kernel's attack surface. Stronger boundaries (microVMs, gVisor) add a second layer.",
    move: mv("Shared Kernel", "process", 40),
  },
  {
    id: "iso-kpti",
    prompt: "What does kernel page-table isolation (KPTI) do against Meltdown?",
    options: ["Encrypts all kernel memory", "Turns off speculative execution", "Randomises the kernel base address at every boot", "Keeps almost all kernel memory out of the page tables in use while user code runs"],
    answer: 3,
    explain: "If the kernel is not mapped while user code runs, speculation cannot read it. The cost is switching page tables on each syscall or interrupt, softened by PCID tags so the TLB is not fully flushed.",
    move: mv("Page Split", "memory", 40),
  },
  {
    id: "iso-mac-root",
    prompt: "A compromised daemon running as root under SELinux, confined in type httpd_t, tries to read a file labelled shadow_t. No policy rule allows it. What happens?",
    options: ["It succeeds, because root bypasses every check", "It is denied: SELinux is default-deny on types, even for root", "It succeeds but is logged", "It is denied only if the file mode is 0600"],
    answer: 1,
    explain: "SELinux decisions come from the policy on type pairs, in addition to normal Unix permissions. Root's uid does not matter; without an allow rule the access is refused, which is what limits a compromised service.",
    move: mv("Type Wall", "memory", 38),
  },
  {
    id: "iso-secure-vs-measured",
    prompt: "What is the difference between Secure Boot and measured boot?",
    options: ["Secure Boot refuses to run unsigned boot components; measured boot records hashes in the TPM for later attestation", "They are two names for the same thing", "Measured boot blocks unsigned code; Secure Boot only logs it", "Secure Boot needs a TPM; measured boot does not"],
    answer: 0,
    explain: "Secure Boot is enforcement (a bad signature stops the chain). Measured boot is evidence: each stage is hashed into PCRs so a verifier can see what actually ran. Systems often use both.",
    move: mv("Chain Check", "memory", 38),
  },
];

export const ISOLATION_EXTRA: Question[] = [
  {
    id: "iso-seccomp-toctou",
    prompt: "Why can a seccomp filter not reliably allow open() only for one particular pathname?",
    options: ["Filters cannot see the syscall number", "Filters run only after the syscall finishes", "Seccomp is limited to network calls", "The path is passed as a pointer; the filter sees only the pointer value, and the memory can change after the check"],
    answer: 3,
    explain: "Seccomp inspects register values, not memory they point to, and another thread could rewrite the string after the filter ran. Path-based policy belongs to an LSM, a mount namespace or Landlock.",
    move: mv("Pointer Trap", "process", 34),
  },
  {
    id: "iso-apparmor-path",
    prompt: "How does AppArmor mainly decide what a confined program may open?",
    options: ["By a type label stored on each inode", "By the owner's uid", "By path-based rules in a per-program profile", "By the file's modification time"],
    answer: 2,
    explain: "AppArmor profiles list paths and permissions. SELinux instead labels objects with types. Both are mandatory access control layered over normal Unix permissions.",
    move: mv("Profile Read", "memory", 32),
  },
  {
    id: "iso-spectre-v1",
    prompt: "What does Spectre variant 1 (bounds-check bypass) exploit?",
    options: ["A bug in the file system", "A mispredicted bounds check: the CPU speculatively reads out of bounds and leaves a trace in the cache", "A race between two threads on a lock", "A missing password check in the kernel"],
    answer: 1,
    explain: "The attacker trains the branch predictor, then supplies an out-of-range index. The speculative read is discarded architecturally but its cache footprint can be timed. Index masking and speculation barriers cut it off.",
    move: mv("Branch Train", "memory", 36),
  },
  {
    id: "iso-docker-sock",
    prompt: "A container has /var/run/docker.sock mounted inside. What does that effectively give code in the container?",
    options: ["Control of the host's Docker daemon, which usually runs as root, so effectively root on the host", "Read access to the container's own logs only", "Nothing: sockets cannot cross namespaces", "A faster network"],
    answer: 0,
    explain: "Anyone who can talk to the daemon can ask it to start a privileged container with the host's filesystem mounted. Mounting the socket is equivalent to handing over host root.",
    move: mv("Socket Grab", "process", 36),
  },
  {
    id: "iso-nnp-setuid",
    prompt: "A process has no_new_privs set and executes a setuid-root binary. What happens?",
    options: ["It becomes root as usual", "It runs without gaining the setuid privilege", "The exec fails with a segmentation fault", "It gains every capability"],
    answer: 1,
    explain: "no_new_privs makes execve unable to grant more privilege than the caller already has, so the setuid bit (and file capabilities) no longer elevate. That is what makes unprivileged sandboxing safe.",
    move: mv("No New Privs", "process", 34),
  },
  {
    id: "iso-harden-multi",
    kind: "multi",
    prompt: "Which settings reduce the blast radius of a compromised container? Pick all.",
    options: ["Drop capabilities the workload does not need", "Run as a non-root user or inside a user namespace", "Start it with --privileged for convenience", "Mount the root filesystem read-only"],
    answers: [0, 1, 3],
    explain: "Fewer capabilities, an unprivileged identity and an immutable root all remove things an attacker could use. --privileged does the opposite: it grants every capability and exposes host devices.",
    move: mv("Harden", "process", 34),
  },
  {
    id: "iso-escape-multi",
    kind: "multi",
    prompt: "Which container configurations commonly allow an escape to the host? Pick all.",
    options: ["Running with --privileged", "Mounting the Docker socket inside", "Adding CAP_SYS_ADMIN", "A read-only root filesystem"],
    answers: [0, 1, 2],
    explain: "The first three hand the container host-level powers. A read-only root filesystem is a hardening measure, not a hole.",
    move: mv("Escape Route", "process", 36),
  },
  {
    id: "iso-spec-mitig",
    kind: "multi",
    prompt: "Which are real mitigations for Meltdown or Spectre classes of bugs? Pick all.",
    options: ["Kernel page-table isolation", "Retpolines for indirect branches", "Masking array indices after bounds checks (array_index_nospec)", "Doubling the swap space"],
    answers: [0, 1, 2],
    explain: "KPTI addresses Meltdown, retpolines address Spectre variant 2 and index masking addresses variant 1. Swap size has nothing to do with speculation.",
    move: mv("Mitigate", "memory", 34),
  },
  {
    id: "iso-pcr-facts",
    kind: "multi",
    prompt: "Which statements about TPM PCRs are true? Pick all.",
    options: ["Software can only extend a PCR, not write an arbitrary value", "Extending the same measurements in a different order gives a different value", "Root can set any PCR to any value it likes", "A PCR keeps its value unchanged across a reboot"],
    answers: [0, 1],
    explain: "Extend hashes the old value with the new measurement, so order matters and nobody can write a chosen value. PCRs reset when the platform restarts and are rebuilt by the new boot's measurements.",
    move: mv("PCR Facts", "memory", 34),
  },
  {
    id: "iso-order-seccomp",
    kind: "order",
    prompt: "Put sandboxing a process with seccomp in order.",
    steps: [
      "Set no_new_privs with prctl",
      "Install the BPF filter with seccomp()",
      "The program calls a syscall outside the allowlist",
      "The kernel applies the filter's action, for example killing the process",
    ],
    explain: "The unprivileged install needs no_new_privs first. Once installed the filter checks every later syscall, including those of children and after exec, and cannot be taken off.",
    move: mv("Sandbox Up", "process", 34),
  },
  {
    id: "iso-order-boot",
    kind: "order",
    prompt: "Put a Secure Boot chain in order.",
    steps: [
      "Firmware verifies the bootloader's signature against its key database",
      "The bootloader verifies the kernel image",
      "The kernel verifies signed modules as it loads them",
      "User space starts",
    ],
    explain: "Each stage vouches for the next, starting from keys the firmware already trusts. If any signature fails the chain stops there.",
    move: mv("Chain Link", "memory", 34),
  },
  {
    id: "iso-order-userns",
    kind: "order",
    prompt: "Put the start of an unprivileged container in order.",
    steps: [
      "Create a new user namespace with CLONE_NEWUSER",
      "Write uid_map and gid_map for it",
      "As namespace root, create the pid, mount and network namespaces",
      "pivot_root into the container's filesystem and exec its init",
    ],
    explain: "The user namespace comes first because it is what gives an unprivileged process the capabilities to create the others, and ids must be mapped before they mean anything. The root filesystem swap and exec come last.",
    move: mv("Container Boot", "process", 34),
  },
  {
    id: "iso-num-slots",
    kind: "numeric",
    prompt: "A kernel base can be any 16 MiB-aligned address inside a 2048 MiB window. How many possible bases are there?",
    answer: kaslrSlots(2048, 16),
    unit: "slots",
    explain: "2048 / 16 = 128 slots, 7 bits. Few bits and any pointer leak make KASLR a weak defence on its own.",
    move: mv("Slot Count", "memory", 32),
  },
  {
    id: "iso-num-pcr",
    kind: "numeric",
    prompt: "Three different measurements are extended into one PCR in some order. How many different final values can come out (no collisions)?",
    answer: pcrOrderings(3),
    unit: "values",
    explain: "Each order gives a different chain of hashes: 3! = 6.",
    move: mv("Order Count", "memory", 30),
  },
  {
    id: "iso-num-boot",
    kind: "numeric",
    prompt: "A boot chain has five stages and the signature check of the third one fails. Stages one and two ran. How many stages execute in total?",
    answer: bootStagesRun([true, true, false, true, true]),
    unit: "stages",
    explain: "Verification happens before each stage runs, so the chain stops at the failing stage: only stages 1 and 2 execute, 2 in total. The later stages are never reached.",
    move: mv("Chain Break", "memory", 30),
  },
];
