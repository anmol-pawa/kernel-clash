import type { Generator, McqQ, NumericQ } from "@/game/engine/question";
import { NICE_0_WEIGHT, avgVruntime, dirtyLimits, eevdfPick, faultAroundFaults, numaAvgNs, oomBadness, oomVictim, ringSizes, submitSyscalls, virtualDeadline, type EevdfTask, type OomProc } from "@/game/sim/modern";
import { tlbReach } from "@/game/sim/allocator";
import { rng } from "@/lib/rng";

/**
 * Seeded problems for Gym 10, "Modern Linux internals" (as of December 2026).
 * Every answer comes from the simulators in `game/sim/modern.ts` and
 * `game/sim/allocator.ts`; tests/linuxGym.test.ts re-solves them by hand.
 */
const mv = (name: string, type: "scheduler" | "process" | "memory" | "io" | "storage", power: number) => ({ name, type, power });

/** Fisher-Yates the options and report where the keyed one landed. */
const mcq = (id: string, prompt: string, key: string, wrong: string[], explain: string, move: McqQ["move"], seed: number): McqQ => {
  const r = rng(seed ^ 0x7f4a);
  const options = r.shuffle([key, ...wrong]);
  return { id, prompt, options, answer: options.indexOf(key), explain, move };
};

/** Which task does EEVDF run? Eligibility first, then the earliest virtual deadline. */
export const eevdfPickGen: Generator = {
  id: "gen-linux-eevdf-pick",
  topic: "EEVDF: the next task to run",
  make(seed): McqQ {
    const r = rng(seed ^ 0xee5d);
    // Search until the earliest-deadline task is NOT the one EEVDF may pick, so eligibility matters.
    for (let tries = 0; tries < 200; tries++) {
      const names = ["A", "B", "C", "D"];
      const tasks: EevdfTask[] = names.map((name) => ({ name, weight: NICE_0_WEIGHT, vruntime: 100 + 4 * r.int(0, 6), sliceMs: r.pick([2, 4, 6, 12, 24]) }));
      const picked = eevdfPick(tasks);
      const earliest = tasks.reduce((b, t) => (virtualDeadline(t) < virtualDeadline(b) ? t : b));
      const dls = tasks.map(virtualDeadline);
      if (picked.name === earliest.name || new Set(dls).size < 4) continue;
      const v = avgVruntime(tasks);
      const list = tasks.map((t) => `${t.name} (vruntime ${t.vruntime}, slice ${t.sliceMs} ms)`).join(", ");
      return mcq(
        `${this.id}#${seed}`,
        `Four equal-weight tasks are runnable: ${list}. Slice is added to vruntime to form the virtual deadline. Which does EEVDF run next?`,
        picked.name,
        names.filter((n) => n !== picked.name),
        `Average virtual time V = ${Math.round(v * 100) / 100}. Deadlines are ${tasks.map((t) => `${t.name} ${virtualDeadline(t)}`).join(", ")}. ${earliest.name} has the earliest deadline but a vruntime above V, so it is ahead of its share and not eligible. Of the eligible tasks, ${picked.name} has the earliest deadline.`,
        mv("Eligible First", "scheduler", 36),
        seed,
      );
    }
    throw new Error("no EEVDF problem found");
  },
};

/** Submission syscalls: one per op, or one per batch with io_uring. */
export const uringSyscallsGen: Generator = {
  id: "gen-linux-uring-batch",
  topic: "io_uring: submission syscalls",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x10c1);
    const batch = r.pick([8, 16, 32, 64]);
    const ops = batch * r.int(2, 40) + r.pick([0, 0, 1, 3]);
    const plain = submitSyscalls(ops, "syscall-per-op");
    const ring = submitSyscalls(ops, "io_uring", batch);
    return {
      kind: "numeric",
      id: `${this.id}#${seed}`,
      prompt: `A server issues ${ops} reads. With one read() per request that is ${plain} system calls. With io_uring, submitting ${batch} queued requests per io_uring_enter, how many submission syscalls are needed?`,
      answer: ring,
      unit: "calls",
      explain: `Each io_uring_enter submits up to ${batch} entries, so ceil(${ops} / ${batch}) = ${ring} calls instead of ${plain}. (With SQPOLL a kernel thread polls the ring and it can be zero while that thread is awake.)`,
      move: mv("Batch Submit", "io", 34),
    };
  },
};

/** io_uring_setup rounds the SQ up to a power of two and defaults the CQ to twice that. */
export const uringRingGen: Generator = {
  id: "gen-linux-uring-ring",
  topic: "io_uring: ring sizes",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x61d9);
    const entries = r.pick([20, 48, 100, 200, 500, 1000, 3000]);
    const { sq, cq } = ringSizes(entries);
    const askCq = r.next() < 0.5;
    return {
      kind: "numeric",
      id: `${this.id}#${seed}`,
      prompt: `An app calls io_uring_setup asking for ${entries} entries and sets no special flags. How many entries does the kernel give the ${askCq ? "completion queue" : "submission queue"}?`,
      answer: askCq ? cq : sq,
      unit: "entries",
      explain: `The SQ is rounded up to the next power of two: ${sq}. The CQ defaults to twice the SQ: ${cq}. A bigger CQ matters because completions can be outstanding for many requests at once.`,
      move: mv("Ring Sizing", "io", 34),
    };
  },
};

/** Fault-around: one minor fault maps a whole 16-page window of cached file pages. */
export const faultAroundGen: Generator = {
  id: "gen-linux-faultaround",
  topic: "mmap: minor faults with fault-around",
  make(seed): NumericQ {
    const r = rng(seed ^ 0xfa17);
    const pages = r.pick([16, 32, 48, 100, 160, 256, 1000]);
    const faults = faultAroundFaults(pages);
    return {
      kind: "numeric",
      id: `${this.id}#${seed}`,
      prompt: `A process mmap()s a file that is already in the page cache and reads ${pages} consecutive 4 KiB pages from a window-aligned start. The kernel's fault-around maps up to 64 KiB around each read fault. How many page faults does the loop take?`,
      answer: faults,
      unit: "faults",
      explain: `64 KiB is 16 pages, so one fault maps the 16-page window it falls in. ceil(${pages} / 16) = ${faults}. Without fault-around every one of the ${pages} pages would fault once. The pages are already cached, so these are minor faults: no disk read.`,
      move: mv("Window Map", "memory", 32),
    };
  },
};

/** OOM victim by badness (oom_score_adj shifts the score by adj/1000 of total memory). */
export const oomVictimGen: Generator = {
  id: "gen-linux-oom-victim",
  topic: "OOM killer: who dies",
  make(seed): McqQ {
    const r = rng(seed ^ 0x00a1);
    const totalPages = 1_000_000;
    for (let tries = 0; tries < 200; tries++) {
      const names = ["db", "cache", "worker", "agent"];
      const procs: OomProc[] = names.map(() => ({ rssPages: r.int(20, 400) * 1000, swapPages: r.pick([0, 0, 20000]), pgtablePages: r.int(1, 8) * 100, adj: r.pick([-1000, -500, 0, 0, 0, 300, 500, 1000]) }));
      const victim = oomVictim(procs, totalPages);
      if (victim === null) continue;
      const scores = procs.map((p) => oomBadness(p, totalPages));
      const sorted = scores.filter((s): s is number => s !== null).sort((a, b) => b - a);
      if (sorted.length < 3 || sorted[0] === sorted[1]) continue;
      // make the problem interesting: the biggest process by RSS must not be the victim
      const biggest = procs.reduce((b, p, i) => (p.rssPages > procs[b].rssPages ? i : b), 0);
      if (biggest === victim) continue;
      const rows = procs.map((p, i) => `${names[i]}: RSS ${p.rssPages / 250} MiB, swap ${p.swapPages / 250} MiB, oom_score_adj ${p.adj}`).join("; ");
      return mcq(
        `${this.id}#${seed}`,
        `The system has 4000 MiB (1,000,000 pages of 4 KiB) and runs out of memory. Page-table memory is small. Processes: ${rows}. Which does the global OOM killer pick?`,
        names[victim],
        names.filter((_, i) => i !== victim),
        `Badness is resident + swapped + page-table pages, plus oom_score_adj × total pages / 1000 (so +1000 adds all of memory, -1000 exempts the task). Scores: ${names.map((n, i) => `${n} ${scores[i] ?? "exempt"}`).join(", ")}. The highest score dies, and it is not always the biggest process.`,
        mv("Badness Strike", "memory", 36),
        seed,
      );
    }
    throw new Error("no OOM problem found");
  },
};

/** Writeback thresholds from vm.dirty_background_ratio and vm.dirty_ratio. */
export const dirtyGen: Generator = {
  id: "gen-linux-dirty",
  topic: "Page cache: dirty-page thresholds",
  make(seed): NumericQ {
    const r = rng(seed ^ 0xd127);
    const availMB = r.pick([1000, 2000, 4000, 8000, 16000]);
    const bg = r.pick([5, 10, 15]);
    const hard = bg + r.pick([5, 10, 15]);
    const lim = dirtyLimits(availMB, bg, hard);
    const askHard = r.next() < 0.5;
    return {
      kind: "numeric",
      id: `${this.id}#${seed}`,
      prompt: `A machine has ${availMB} MiB of memory available for the page cache, vm.dirty_background_ratio = ${bg} and vm.dirty_ratio = ${hard}. At how many MiB of dirty data ${askHard ? "are writing processes throttled and made to wait on writeback" : "do the background flusher threads start writing out"}?`,
      answer: askHard ? lim.throttleMB : lim.backgroundMB,
      unit: "MiB",
      explain: `${bg}% of ${availMB} MiB = ${lim.backgroundMB} MiB starts background writeback (processes are not slowed). ${hard}% = ${lim.throttleMB} MiB is the hard point where writers are throttled in write(). The background ratio is the lower one, so flushing normally keeps writers from ever hitting the hard limit.`,
      move: mv("Flush Gate", "storage", 32),
    };
  },
};

/** Average memory latency with a given local-access share on a two-node NUMA box. */
export const numaGen: Generator = {
  id: "gen-linux-numa",
  topic: "NUMA: average access latency",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x2a11);
    const local = r.pick([80, 90, 100, 120]);
    const remote = local + r.pick([40, 60, 80, 100]);
    const pct = r.pick([50, 60, 70, 80, 90, 95]);
    const avg = Math.round(numaAvgNs(pct, local, remote) * 100) / 100;
    return {
      kind: "numeric",
      id: `${this.id}#${seed}`,
      prompt: `On a two-node NUMA machine a local memory access takes ${local} ns and a remote one ${remote} ns. A thread's pages are ${pct}% local. What is its average access latency in ns (2 d.p.)?`,
      answer: avg,
      unit: "ns",
      explain: `${pct}% × ${local} + ${100 - pct}% × ${remote} = ${avg} ns. Keeping the threads and their memory on one node (first-touch placement, pinning, or automatic NUMA balancing) pulls the average toward ${local}.`,
      move: mv("Node Hop", "memory", 34),
    };
  },
};

/** TLB reach with 4 KiB versus 2 MiB pages. */
export const hugeReachGen: Generator = {
  id: "gen-linux-thp-reach",
  topic: "Huge pages: TLB reach",
  make(seed): NumericQ {
    const r = rng(seed ^ 0x7192);
    const entries = r.pick([32, 64, 128, 1024, 1536]);
    const reachMB = tlbReach(entries, 2 * 1024 ** 2) / 1024 ** 2;
    const smallMB = tlbReach(entries, 4096) / 1024 ** 2;
    return {
      kind: "numeric",
      id: `${this.id}#${seed}`,
      prompt: `A TLB has ${entries} entries. With 4 KiB pages it reaches ${smallMB} MiB. If the hot data is backed by 2 MiB transparent huge pages instead, how many MiB can the TLB cover?`,
      answer: reachMB,
      unit: "MiB",
      explain: `Reach = entries × page size = ${entries} × 2 MiB = ${reachMB} MiB, which is 512 times ${smallMB} MiB. That is why THP helps big heaps, and why compaction stalls and bloat make many latency-sensitive services use madvise mode (or turn it off).`,
      move: mv("Wide Reach", "memory", 34),
    };
  },
};

export const LINUX_GENERATORS: Generator[] = [eevdfPickGen, uringSyscallsGen, uringRingGen, faultAroundGen, oomVictimGen, dirtyGen, numaGen, hugeReachGen];
