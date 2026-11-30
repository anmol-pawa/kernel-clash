/**
 * Performance-tool reading lab. A seeded machine snapshot is built for each of
 * ten classic situations and printed the way `vmstat`, `top`, `top -H`,
 * `iostat -x` and `perf top` print it (abbreviated; real column sets differ a
 * little between procps-ng / sysstat versions, as of 2026). A separate
 * classifier reads only the numbers and names the bottleneck. Tests prove that
 * for many seeds each scenario is classified as exactly itself, and that the
 * numbers are internally consistent (CPU columns sum to 100, Little's law ties
 * the disk queue to throughput and latency), so grading is done by code.
 */
import { rng, type Rng } from "@/lib/rng";

export type PerfId = "cpu" | "runq" | "disk" | "swap" | "lock" | "kernel" | "cache" | "idle" | "steal" | "onethread";

export const PERF_IDS: readonly PerfId[] = ["cpu", "runq", "disk", "swap", "lock", "kernel", "cache", "idle", "steal", "onethread"];

export interface PerfDiag {
  label: string;
  /** what the numbers show and what to do about it */
  why: string;
}

export const PERF_DIAGS: Readonly<Record<PerfId, PerfDiag>> = {
  cpu: { label: "CPU-bound: every core busy in user code", why: "us is near 90% and the run queue is about as long as the number of cores, with no I/O wait. The work is real computation: profile with perf to find the hot function, or add capacity." },
  runq: { label: "Run queue far longer than the core count", why: "r is several times the number of cores and the load average follows it: far more runnable threads than CPUs. Everything runs, but each task waits its turn, so latency climbs. Cut the thread count, add cores or shed load." },
  disk: { label: "Disk-bound: tasks blocked on a saturated device", why: "High wa with threads in D state, b above zero and the device at ~100% util with a long await and queue. Swap is quiet, so this is real file I/O. Reduce or batch the I/O, or use a faster device." },
  swap: { label: "Memory pressure: the system is swapping", why: "Free memory is gone, there is little page cache left to drop, and si/so show pages moving to and from swap while kswapd burns CPU. Add memory, shrink the working set or cap the biggest consumer; do not tune the disk." },
  lock: { label: "Lock contention: threads asleep on a mutex", why: "CPU is mostly idle and the run queue is short, yet the context-switch rate is huge and the profile is full of futex and lock-wait symbols. Threads spend their time sleeping and waking on one lock. Shrink the critical section or shard the lock." },
  kernel: { label: "Kernel time dominates: too many system calls", why: "sy is well above us and the profile is kernel syscall entry and VFS code. The program crosses into the kernel for tiny amounts of work (for example one-byte reads). Batch the calls or use buffered I/O." },
  cache: { label: "Healthy: free is low only because the page cache is full", why: "Free memory is near zero but buff/cache holds most of RAM and there is no swap traffic or I/O wait. The kernel keeps spare memory as reclaimable cache on purpose; judge pressure by si/so and available memory, not by `free`." },
  idle: { label: "Healthy: the machine is idle", why: "Nearly all of the CPU is idle, the load average is close to zero, there is no I/O wait and the disk is quiet. Nothing to fix; this is what a machine waiting for work looks like." },
  steal: { label: "A noisy neighbour: the hypervisor steals CPU", why: "st is large: the VM is runnable but the host is running someone else's vCPU. Nothing inside the guest explains it. Move to a less crowded host, use dedicated or larger instances, or reduce the vCPU count." },
  onethread: { label: "One thread is pegged, so the box looks idle", why: "Total CPU looks low and the load average is about 1, but one thread sits at ~100% of a single core while the others sleep. A single-threaded stage is the bottleneck: Amdahl's law. Parallelise it; adding cores will not help." },
};

export interface VmRow {
  r: number; b: number; swpd: number; free: number; buff: number; cache: number;
  si: number; so: number; bi: number; bo: number; in: number; cs: number;
  us: number; sy: number; id: number; wa: number; st: number;
}

export interface DiskStat {
  dev: string; rs: number; ws: number; rkb: number; wkb: number;
  /** average time a request spends queued plus served, ms */
  await: number;
  /** average queue length */
  aqu: number;
  util: number;
}

export interface ThreadRow { tid: number; cmd: string; cpu: number; state: "R" | "S" | "D" }
export interface PerfSym { pct: number; kernel: boolean; sym: string }

export interface Snapshot {
  kind: PerfId;
  seed: number;
  host: string;
  cores: number;
  /** MiB */
  memTotal: number;
  /** MiB */
  swapTotal: number;
  load: [number, number, number];
  vm: VmRow[];
  disk: DiskStat;
  threads: ThreadRow[];
  perf: PerfSym[];
  symptom: string;
}

type Range = readonly [number, number];
const between = (r: Rng, [lo, hi]: Range) => r.int(lo, hi);
const HOSTS = ["api-7", "worker-3", "db-replica-2", "batch-11", "edge-5", "ingest-4"];
const APPS = ["orderd", "billingd", "feedsync", "indexer", "reportgen", "resizer"];

interface Cfg {
  us: Range; sy: Range; wa: Range; st: Range;
  r: Range; b: Range; si: Range; so: Range; bi: Range; bo: Range; in: Range; cs: Range;
  /** percent of RAM */
  free: Range; cache: Range;
  /** percent of swap in use */
  swapUsed: Range;
  /** load average as a multiple of the core count; the 1-minute value is first */
  load: Range;
  util: Range; await: Range; iops: Range;
  symptom: string;
}

const base: Cfg = {
  us: [20, 30], sy: [2, 4], wa: [0, 1], st: [0, 0],
  r: [1, 3], b: [0, 0], si: [0, 0], so: [0, 0], bi: [0, 40], bo: [10, 80], in: [900, 1800], cs: [1500, 3500],
  free: [22, 38], cache: [22, 34], swapUsed: [0, 2], load: [10, 40], util: [1, 6], await: [1, 3], iops: [20, 90],
  symptom: "",
};

const CFG: Record<PerfId, Partial<Cfg>> = {
  cpu: { us: [88, 94], sy: [2, 4], r: [0, 0], in: [2000, 3500], cs: [2500, 5000], load: [95, 110], symptom: "Requests are slow and the dashboards show the CPUs pinned." },
  runq: { us: [84, 87], sy: [8, 10], r: [0, 0], in: [6000, 9000], cs: [30000, 60000], load: [380, 520], symptom: "The service answers, but tail latency is ten times the usual and keeps growing." },
  disk: { us: [3, 7], sy: [2, 4], wa: [42, 62], r: [0, 1], b: [5, 12], bi: [18000, 40000], bo: [8000, 30000], in: [1500, 3000], cs: [2500, 5000], util: [97, 100], await: [45, 130], iops: [900, 2400], symptom: "The nightly report takes hours, yet the CPUs are mostly idle." },
  swap: { us: [10, 18], sy: [10, 16], wa: [20, 34], r: [1, 3], b: [3, 8], si: [3000, 9000], so: [3500, 9500], bi: [4000, 9000], bo: [4000, 9000], free: [0, 1], cache: [2, 6], swapUsed: [70, 96], load: [60, 140], util: [70, 95], await: [20, 60], iops: [300, 700], symptom: "Everything crawls and the terminal lags; the job's data set grew last week." },
  lock: { us: [8, 14], sy: [8, 12], r: [1, 3], in: [4000, 7000], cs: [150000, 300000], load: [12, 30], symptom: "Adding worker threads made throughput worse and the CPUs are half asleep." },
  kernel: { us: [14, 22], sy: [58, 68], r: [0, 0], in: [30000, 55000], cs: [50000, 90000], load: [95, 110], symptom: "CPU is saturated but the application does very little useful work per second." },
  cache: { us: [12, 22], sy: [2, 4], free: [1, 3], cache: [58, 72], symptom: "A teammate paged you: `free` shows only 1% of memory unused." },
  idle: { us: [0, 2], sy: [0, 1], r: [0, 1], in: [300, 700], cs: [400, 900], load: [0, 3], util: [0, 2], await: [1, 2], iops: [0, 8], bi: [0, 4], bo: [0, 12], symptom: "A new instance has been up all morning and someone wants it resized." },
  steal: { us: [40, 52], sy: [3, 5], st: [20, 32], r: [0, 0], in: [2000, 3500], cs: [3000, 6000], load: [70, 95], symptom: "Latency spikes at random times; nothing changed in the app." },
  onethread: { us: [0, 0], sy: [0, 1], r: [1, 2], in: [900, 1800], cs: [1500, 3000], load: [11, 14], symptom: "Batch jobs are slow, yet the dashboards say the host is mostly idle." },
};


function build(kind: PerfId, seed: number): Snapshot {
  const r = rng(seed * 7919 + PERF_IDS.indexOf(kind) * 104729 + 3);
  const cores = r.pick([4, 8, 16] as const);
  const cfg: Cfg = { ...base, ...CFG[kind] };
  const memTotal = cores * 2048;
  const swapTotal = 2048;
  const host = r.pick(HOSTS);
  const app = r.pick(APPS);

  // per-kind fields that depend on the core count
  const baseUs = kind === "onethread" ? Math.round(100 / cores) : between(r, cfg.us);
  const runq = kind === "cpu" ? r.int(cores, cores + 2) : kind === "runq" ? r.int(cores * 4, cores * 6) : kind === "kernel" || kind === "steal" ? r.int(cores - 1, cores + 1) : between(r, cfg.r);
  const usBase = kind === "onethread" ? baseUs + r.int(0, 2) : baseUs;

  const vm: VmRow[] = [];
  const memKb = memTotal * 1024;
  const swapKb = swapTotal * 1024;
  const freeBase = Math.round(memKb * (between(r, cfg.free) / 100));
  const cacheBase = Math.round(memKb * (between(r, cfg.cache) / 100));
  const swpd = Math.round(swapKb * (between(r, cfg.swapUsed) / 100));
  const jit = (v: number, s: number) => Math.max(0, v + r.int(-s, s));
  for (let i = 0; i < 4; i++) {
    const us = jit(usBase, 1);
    const sy = jit(between(r, cfg.sy), 0);
    const wa = jit(between(r, cfg.wa), 1);
    const st = kind === "steal" ? jit(between(r, cfg.st), 2) : 0;
    const id = 100 - us - sy - wa - st;
    vm.push({
      r: Math.max(0, runq + r.int(-1, 1)), b: between(r, cfg.b), swpd, free: jit(freeBase, 2048), buff: Math.round(memKb * 0.02), cache: jit(cacheBase, 4096),
      si: between(r, cfg.si), so: between(r, cfg.so), bi: between(r, cfg.bi), bo: between(r, cfg.bo), in: between(r, cfg.in), cs: between(r, cfg.cs),
      us, sy, id, wa, st,
    });
  }

  const loadMul = (between(r, cfg.load) / 100) * cores;
  const load: [number, number, number] =
    kind === "idle" ? [loadMul / cores / 10, 0.02, 0.01] : kind === "onethread" ? [1 + r.int(0, 15) / 100, 1 + r.int(0, 8) / 100, 0.9] : [round2(loadMul), round2(loadMul * 0.93), round2(loadMul * 0.8)];
  if (kind === "idle") load[0] = round2(r.int(0, 8) / 100);

  const iops = between(r, cfg.iops);
  const aw = between(r, cfg.await);
  const rs = Math.round(iops * (kind === "disk" ? 0.7 : 0.3));
  const ws = iops - rs;
  const disk: DiskStat = {
    dev: kind === "swap" ? "dm-1" : "nvme0n1", rs, ws, rkb: rs * 16, wkb: ws * 24, await: aw, aqu: round2(((rs + ws) * aw) / 1000), util: between(r, cfg.util),
  };

  const threads = threadsFor(kind, r, cores, app);
  const perf = perfFor(kind, r, app);
  return { kind, seed, host, cores, memTotal, swapTotal, load, vm, disk, threads, perf, symptom: `${host}: ${cfg.symptom}` };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function threadsFor(kind: PerfId, r: Rng, cores: number, app: string): ThreadRow[] {
  const t = (cmd: string, cpu: number, state: ThreadRow["state"]): ThreadRow => ({ tid: 2000 + r.int(0, 7000), cmd, cpu, state });
  const rows: ThreadRow[] = [];
  const many = (n: number, lo: number, hi: number, state: ThreadRow["state"], name = `${app}-w`) => { for (let i = 0; i < n; i++) rows.push(t(name, r.int(lo, hi), state)); };
  switch (kind) {
    case "cpu": many(Math.min(cores, 6), 88, 99, "R"); break;
    case "runq": many(6, 18, 26, "R"); break;
    case "disk": many(4, 1, 4, "D"); rows.push(t("jbd2/nvme0n1", 3, "D")); break;
    case "swap": rows.push(t("kswapd0", r.int(25, 45), "R")); many(3, 2, 8, "D"); break;
    case "lock": many(6, 3, 9, "S"); break;
    case "kernel": many(Math.min(cores, 6), 85, 99, "R"); break;
    case "cache": many(3, 3, 8, "S"); break;
    case "idle": many(2, 0, 1, "S"); break;
    case "steal": many(Math.min(cores, 6), 40, 55, "R"); break;
    case "onethread": rows.push(t(`${app}-main`, r.int(98, 100), "R")); many(4, 0, 1, "S", `${app}-io`); break;
  }
  return rows.sort((a, b) => b.cpu - a.cpu);
}

function perfFor(kind: PerfId, r: Rng, app: string): PerfSym[] {
  const mk = (rows: [string, boolean, number, number][]): PerfSym[] => rows.map(([sym, kernel, lo, hi]) => ({ sym, kernel, pct: r.int(lo, hi) })).sort((a, b) => b.pct - a.pct);
  switch (kind) {
    case "cpu": return mk([[`${app}::hash_block`, false, 38, 52], [`${app}::parse_record`, false, 14, 22], ["memcpy", false, 6, 10], ["__memmove_avx_unaligned", false, 3, 5]]);
    case "runq": return mk([[`${app}::handle_request`, false, 30, 42], ["pick_next_task_fair", true, 8, 12], ["__schedule", true, 6, 10], [`${app}::serialize`, false, 8, 14]]);
    case "disk": return mk([["io_schedule", true, 30, 45], ["blk_mq_submit_bio", true, 8, 14], ["ext4_file_write_iter", true, 4, 8], ["native_safe_halt", true, 5, 9]]);
    case "swap": return mk([["shrink_inactive_list", true, 24, 34], ["try_to_unmap_one", true, 10, 16], ["do_swap_page", true, 6, 12], ["lru_gen_scan_pages", true, 4, 8]]);
    case "lock": return mk([["__lll_lock_wait", false, 28, 38], ["futex_wait_queue", true, 16, 24], ["futex_wake", true, 10, 16], ["pthread_mutex_lock", false, 8, 14]]);
    case "kernel": return mk([["entry_SYSCALL_64_after_hwframe", true, 24, 32], ["ksys_read", true, 14, 20], ["vfs_read", true, 10, 16], [`${app}::next_byte`, false, 8, 12]]);
    case "cache": return mk([[`${app}::tick`, false, 28, 40], ["memcpy", false, 8, 14], ["native_safe_halt", true, 6, 10]]);
    case "idle": return mk([["native_safe_halt", true, 82, 92], ["rcu_gp_kthread", true, 2, 4]]);
    case "steal": return mk([[`${app}::compress`, false, 34, 46], ["native_safe_halt", true, 4, 8], ["memcpy", false, 6, 10]]);
    case "onethread": return mk([[`${app}::merge_sorted`, false, 90, 97], ["memcpy", false, 1, 3]]);
  }
}

export function makeSnapshot(kind: PerfId, seed: number): Snapshot {
  return build(kind, seed);
}

// ---- printing ----

const pad = (v: string | number, w: number) => String(v).padStart(w);

/** `vmstat 1 4`-style lines (memory in KiB). */
export function formatVmstat(s: Snapshot): string[] {
  const out = [
    "procs -----------memory---------- ---swap-- -----io---- -system-- -------cpu-------",
    " r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st",
  ];
  for (const v of s.vm) {
    out.push([pad(v.r, 2), pad(v.b, 2), pad(v.swpd, 7), pad(v.free, 7), pad(v.buff, 6), pad(v.cache, 7), pad(v.si, 4), pad(v.so, 4), pad(v.bi, 5), pad(v.bo, 5), pad(v.in, 4), pad(v.cs, 6), pad(v.us, 2), pad(v.sy, 2), pad(v.id, 2), pad(v.wa, 2), pad(v.st, 2)].join(" "));
  }
  return out;
}

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const col = (s: Snapshot, k: keyof VmRow) => avg(s.vm.map((v) => v[k]));

/** `top`-style summary header (averages of the vmstat samples). */
export function formatTop(s: Snapshot): string[] {
  const f1 = (n: number) => n.toFixed(1);
  const mib = (kb: number) => (kb / 1024).toFixed(1);
  const free = col(s, "free");
  const buffCache = col(s, "buff") + col(s, "cache");
  const swpd = s.vm[0]!.swpd;
  const used = s.memTotal * 1024 - free - buffCache;
  return [
    `top - 14:02:11 up 12 days,  3:41,  1 user,  load average: ${s.load.map((x) => x.toFixed(2)).join(", ")}`,
    `%Cpu(s): ${f1(col(s, "us"))} us, ${f1(col(s, "sy"))} sy,  0.0 ni, ${f1(col(s, "id"))} id, ${f1(col(s, "wa"))} wa,  0.0 hi,  0.0 si, ${f1(col(s, "st"))} st`,
    `MiB Mem : ${s.memTotal.toFixed(1)} total, ${mib(free)} free, ${mib(used)} used, ${mib(buffCache)} buff/cache`,
    `MiB Swap: ${s.swapTotal.toFixed(1)} total, ${(s.swapTotal - swpd / 1024).toFixed(1)} free, ${mib(swpd)} used`,
  ];
}

/** `top -H` thread lines. */
export function formatThreads(s: Snapshot): string[] {
  return [`  TID COMMAND            %CPU S`, ...s.threads.map((t) => `${pad(t.tid, 5)} ${t.cmd.padEnd(17)} ${pad(t.cpu.toFixed(1), 5)} ${t.state}`)];
}

/** `iostat -x`-style device line. */
export function formatIostat(s: Snapshot): string[] {
  const d = s.disk;
  return [
    "Device      r/s    w/s   rkB/s   wkB/s  await  aqu-sz  %util",
    `${d.dev.padEnd(9)} ${pad(d.rs, 5)} ${pad(d.ws, 6)} ${pad(d.rkb, 7)} ${pad(d.wkb, 7)} ${pad(d.await.toFixed(1), 6)} ${pad(d.aqu.toFixed(2), 7)} ${pad(d.util.toFixed(1), 6)}`,
  ];
}

/** `perf top` lines. */
export function formatPerf(s: Snapshot): string[] {
  return s.perf.map((p) => `${pad(p.pct.toFixed(2), 6)}%  [${p.kernel ? "k" : "."}] ${p.sym}`);
}

// ---- classifier ----

export interface PerfFinding {
  id: PerfId;
  /** the numbers that prove it, as printed */
  evidence: string;
}

/** Every diagnosis the snapshot supports, from the numbers only. A well-formed snapshot supports exactly one. */
export function perfFindings(s: Snapshot): PerfFinding[] {
  const out: PerfFinding[] = [];
  const us = col(s, "us"), sy = col(s, "sy"), wa = col(s, "wa"), st = col(s, "st"), r = col(s, "r"), cs = col(s, "cs");
  const swapIo = col(s, "si") + col(s, "so");
  const memKb = s.memTotal * 1024;
  const freePct = (col(s, "free") / memKb) * 100;
  const cachePct = (col(s, "cache") / memKb) * 100;
  const busy = us + sy;
  const topThread = s.threads.reduce((m, t) => Math.max(m, t.cpu), 0);
  const topSym = s.perf[0]?.sym ?? "";
  const f0 = (n: number) => n.toFixed(0);

  if (st >= 15) out.push({ id: "steal", evidence: `st = ${f0(st)}% while us = ${f0(us)}%: the hypervisor is taking CPU` });
  if (swapIo >= 2000 && freePct < 3) out.push({ id: "swap", evidence: `si+so = ${f0(swapIo)} KB/s, free = ${freePct.toFixed(1)}% of RAM, cache = ${cachePct.toFixed(0)}%` });
  if (wa >= 30 && s.disk.util >= 90 && swapIo < 500) out.push({ id: "disk", evidence: `wa = ${f0(wa)}%, ${s.disk.dev} util = ${s.disk.util.toFixed(0)}%, await = ${s.disk.await} ms, b = ${f0(col(s, "b"))}` });
  if (busy <= 40 && cs >= 100000 && /futex|lock/.test(topSym) && wa < 10) out.push({ id: "lock", evidence: `cs = ${f0(cs)}/s with us+sy = ${f0(busy)}%, top symbol ${topSym}` });
  if (sy >= 50 && sy > us) out.push({ id: "kernel", evidence: `sy = ${f0(sy)}% > us = ${f0(us)}%, top symbol ${topSym}` });
  if (r >= 3 * s.cores && busy >= 90) out.push({ id: "runq", evidence: `r = ${f0(r)} on ${s.cores} cores, load average ${s.load[0].toFixed(2)}` });
  if (topThread >= 95 && busy <= 35 && s.cores >= 4 && cs < 20000) out.push({ id: "onethread", evidence: `one thread at ${topThread.toFixed(0)}% of a core, but us+sy = ${f0(busy)}% across ${s.cores} cores` });
  if (us >= 85 && r <= 2 * s.cores && sy < 50 && st < 15) out.push({ id: "cpu", evidence: `us = ${f0(us)}%, r = ${f0(r)} on ${s.cores} cores, wa = ${f0(wa)}%` });
  if (freePct <= 5 && cachePct >= 40 && swapIo === 0 && wa < 5) out.push({ id: "cache", evidence: `free = ${freePct.toFixed(1)}% but cache = ${cachePct.toFixed(0)}% of RAM, si+so = 0, wa = ${f0(wa)}%` });
  if (busy <= 10 && wa <= 5 && s.disk.util <= 10 && topThread < 50 && s.load[0] < 0.5) out.push({ id: "idle", evidence: `id = ${f0(col(s, "id"))}%, load ${s.load[0].toFixed(2)}, disk util ${s.disk.util.toFixed(0)}%` });
  return out;
}

export function perfDiagnose(s: Snapshot): PerfFinding | null {
  const f = perfFindings(s);
  return f.length === 1 ? f[0]! : null;
}

// ---- questions ----

export interface PerfQuestion {
  snapshot: Snapshot;
  options: PerfId[];
  answer: PerfId;
  evidence: string;
}

export function makePerfQuestion(kind: PerfId, seed: number): PerfQuestion {
  const snapshot = makeSnapshot(kind, seed);
  const d = perfDiagnose(snapshot);
  if (!d) throw new Error(`snapshot ${kind}/${seed} is ambiguous`);
  const r = rng(seed * 37 + 11);
  const others = r.shuffle(PERF_IDS.filter((x) => x !== d.id)).slice(0, 3);
  return { snapshot, options: r.shuffle([d.id, ...others]), answer: d.id, evidence: d.evidence };
}

export const gradePerf = (q: PerfQuestion, picked: PerfId): boolean => q.answer === picked;
