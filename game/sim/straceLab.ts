/**
 * `strace` reading lab. Seeded traces for ten classic failures are built from a
 * small syscall model (x86-64 Linux, glibc, `strace -T` style), and a separate
 * analyzer reads any trace and says what is wrong. Tests prove that the analyzer
 * finds exactly the intended diagnosis in every generated trace, so grading is
 * done by code that reads the trace, not by a stored label.
 *
 * Output format is abbreviated: real strace prints more flags and decoded
 * structs. Calls that were repeated many times are collapsed into one line
 * marked `[xN]` (real strace prints every call; `strace -c` summarises them).
 */
import { rng, type Rng } from "@/lib/rng";

export type DiagId = "enoent" | "eacces" | "lockwait" | "refused" | "tinyreads" | "fsync" | "idle" | "emfile" | "spin" | "enomem";

export const DIAG_IDS: readonly DiagId[] = ["enoent", "eacces", "lockwait", "refused", "tinyreads", "fsync", "idle", "emfile", "spin", "enomem"];

export interface Diag {
  label: string;
  /** what the trace shows and what to do about it */
  why: string;
}

export const DIAGS: Readonly<Record<DiagId, Diag>> = {
  enoent: { label: "A file it needs does not exist", why: "openat() on a real path failed with ENOENT and the program then exited non-zero. The ENOENT for /etc/ld.so.preload is normal noise at every start-up. Fix the path or create the file." },
  eacces: { label: "Permission denied opening a file", why: "openat() failed with EACCES: the file exists but this user lacks the permission bits, ACL or LSM rule. Check mode, owner and the process's uid/gid." },
  lockwait: { label: "Blocked forever on a futex", why: "The last call is a futex wait that never returned: the thread is parked on a lock or condition variable nobody releases or signals. Take a thread dump and look for a lock cycle or a lost wake-up." },
  refused: { label: "Nothing is listening at the target", why: "connect() returned ECONNREFUSED: the host answered with a reset because no process listens on that port. Check the service, the port and the address." },
  tinyreads: { label: "Slow: reads one byte per syscall", why: "Tens of thousands of read(fd, buf, 1) calls. Each one pays a user/kernel crossing. Read in big blocks or use buffered I/O." },
  fsync: { label: "Slow: waiting on fsync", why: "Almost all the wall-clock time sits in fsync(), which waits for the device. Batch writes, group commits, or confirm that the durability is really needed." },
  idle: { label: "Healthy: idle, waiting for clients", why: "The server finished setup (listen) and is parked in epoll_wait with an infinite timeout. It is waiting for an event, not stuck; an idle server looks exactly like this." },
  emfile: { label: "Out of file descriptors", why: "openat() hit EMFILE: the per-process fd limit (ulimit -n, often 1024) is full. Usually a descriptor leak: missing close() calls. Fix the leak before raising the limit." },
  spin: { label: "Busy loop on a non-blocking read", why: "recvfrom() on a non-blocking socket returns EAGAIN again and again with no poll or epoll_wait between. The thread spins at 100% CPU. Wait in epoll_wait instead of retrying." },
  enomem: { label: "mmap fails: out of address space or memory", why: "mmap() returned ENOMEM for a huge anonymous mapping: an address-space limit (ulimit -v, cgroup) or strict overcommit refused it. Ask for less or raise the limit." },
};

export interface Call {
  name: string;
  /** argument text; for a call still in progress the closing parenthesis is missing */
  args: string;
  /** return value text; null means the call has not returned (the trace ended inside it) */
  ret: string | null;
  errno?: string;
  /** seconds spent in the call (strace -T) */
  dur: number;
  /** the call happened this many times in a row (collapsed) */
  repeat?: number;
  /** a note instead of a call: this many similar calls were left out */
  omitted?: number;
}

const ERRNO_TEXT: Record<string, string> = {
  ENOENT: "No such file or directory",
  EACCES: "Permission denied",
  ECONNREFUSED: "Connection refused",
  EMFILE: "Too many open files",
  EINPROGRESS: "Operation now in progress",
  EAGAIN: "Resource temporarily unavailable",
  ENOMEM: "Cannot allocate memory",
};

export function formatCall(c: Call): string {
  if (c.omitted) return `/* ${c.omitted} similar ${c.name} calls omitted */`;
  if (c.ret === null) return `${c.name}(${c.args}`;
  const err = c.errno ? ` ${c.errno} (${ERRNO_TEXT[c.errno]})` : "";
  const rep = c.repeat && c.repeat > 1 ? ` [x${c.repeat}]` : "";
  const d = c.dur < 0.1 ? c.dur.toFixed(6) : c.dur.toFixed(3);
  return `${c.name}(${c.args}) = ${c.ret}${err} <${d}>${rep}`;
}

export interface Trace {
  kind: DiagId;
  seed: number;
  command: string;
  /** one line of context, like a ticket */
  symptom: string;
  calls: Call[];
}

const hex = (r: Rng) => "0x" + (0x7f0000000000 + r.int(0, 0xffffff) * 4096).toString(16);
const dur = (r: Rng) => r.int(8, 190) / 1_000_000;
const ok = (name: string, args: string, ret: string, r: Rng): Call => ({ name, args, ret, dur: dur(r) });
const fail = (name: string, args: string, errno: string, r: Rng): Call => ({ name, args, ret: "-1", errno, dur: dur(r) });

/** The start-up every dynamically linked program does (includes the harmless ENOENT). */
function startup(cmd: string, r: Rng): Call[] {
  return [
    ok("execve", `"/usr/bin/${cmd}", ["${cmd}"], 0x7ffd... /* 31 vars */`, "0", r),
    ok("brk", "NULL", hex(r), r),
    fail("openat", 'AT_FDCWD, "/etc/ld.so.preload", O_RDONLY|O_CLOEXEC', "ENOENT", r),
    ok("openat", 'AT_FDCWD, "/etc/ld.so.cache", O_RDONLY|O_CLOEXEC', "3", r),
    ok("mmap", "NULL, 41873, PROT_READ, MAP_PRIVATE, 3, 0", hex(r), r),
    ok("close", "3", "0", r),
    ok("openat", 'AT_FDCWD, "/lib/x86_64-linux-gnu/libc.so.6", O_RDONLY|O_CLOEXEC', "3", r),
    ok("read", '3, "\\177ELF\\2\\1\\1\\3\\0..."..., 832', "832", r),
    ok("mmap", "NULL, 2170256, PROT_READ, MAP_PRIVATE|MAP_DENYWRITE, 3, 0", hex(r), r),
    ok("close", "3", "0", r),
  ];
}

const errExit = (msg: string, r: Rng): Call[] => [
  ok("write", `2, "${msg}\\n", ${msg.length + 1}`, String(msg.length + 1), r),
  { name: "exit_group", args: "1", ret: "?", dur: 0 },
];

const CONF_PATHS = ["/etc/orders/app.conf", "/opt/billing/settings.toml", "/srv/feed/config.yaml", "/etc/mailer/mailer.ini"];
const DENIED_PATHS = ["/var/lib/app/state.db", "/etc/ssl/private/site.key", "/var/log/audit.log", "/data/exports/out.csv"];
const CMDS = ["orderd", "billingd", "feedsync", "mailer", "indexer", "reportgen"];

function build(kind: DiagId, seed: number): Trace {
  const r = rng(seed * 104729 + DIAG_IDS.indexOf(kind) * 31 + 7);
  const cmd = r.pick(CMDS);
  const calls = startup(cmd, r);
  let symptom = "";
  switch (kind) {
    case "enoent": {
      const p = r.pick(CONF_PATHS);
      calls.push(fail("openat", `AT_FDCWD, "${p}", O_RDONLY`, "ENOENT", r), ...errExit(`${cmd}: cannot read config`, r));
      symptom = `${cmd} exits a moment after start and prints a short error.`;
      break;
    }
    case "eacces": {
      const p = r.pick(DENIED_PATHS);
      calls.push(fail("openat", `AT_FDCWD, "${p}", O_RDWR|O_CREAT, 0644`, "EACCES", r), ...errExit(`${cmd}: cannot open data file`, r));
      symptom = `${cmd} works as root but fails under its service account.`;
      break;
    }
    case "lockwait": {
      const a = hex(r);
      calls.push(
        ok("clone3", "{flags=CLONE_VM|CLONE_FS|CLONE_FILES|CLONE_THREAD|CLONE_SYSVSEM}, 88", String(r.int(2000, 9000)), r),
        ok("futex", `${a}, FUTEX_WAKE_PRIVATE, 1`, "0", r),
        { name: "futex", args: `${hex(r)}, FUTEX_WAIT_PRIVATE, 2, NULL`, ret: null, dur: 0 },
      );
      symptom = `${cmd} stopped responding; CPU is at 0%.`;
      break;
    }
    case "refused": {
      const ip = `10.0.${r.int(0, 9)}.${r.int(2, 250)}`;
      const port = r.pick([5432, 6379, 8080, 9092, 3306]);
      calls.push(
        ok("socket", "AF_INET, SOCK_STREAM, IPPROTO_TCP", "3", r),
        fail("connect", `3, {sa_family=AF_INET, sin_port=htons(${port}), sin_addr=inet_addr("${ip}")}, 16`, "ECONNREFUSED", r),
        ...errExit(`${cmd}: backend unavailable`, r),
      );
      symptom = `${cmd} cannot reach its backend and quits at once.`;
      break;
    }
    case "tinyreads": {
      const n = r.int(4, 9) * 10000;
      calls.push(
        ok("openat", `AT_FDCWD, "/data/export/${r.pick(["events", "ledger", "users"])}.log", O_RDONLY`, "3", r),
        { name: "read", args: '3, "x", 1', ret: "1", dur: n * 0.0000009, repeat: n },
        ok("read", '3, "", 1', "0", r),
        ok("close", "3", "0", r),
        { name: "exit_group", args: "0", ret: "?", dur: 0 },
      );
      symptom = `${cmd} takes minutes to scan a 50 MB file on an idle machine.`;
      break;
    }
    case "fsync": {
      const f = r.int(4, 6);
      calls.push(ok("openat", `AT_FDCWD, "/var/lib/${cmd}/wal.log", O_WRONLY|O_APPEND|O_CREAT, 0644`, "3", r));
      for (let i = 0; i < f; i++) {
        calls.push(ok("write", `3, "record ${i}..."..., 4096`, "4096", r), { name: "fsync", args: "3", ret: "0", dur: r.int(220, 900) / 1000 });
      }
      calls.push({ name: "exit_group", args: "0", ret: "?", dur: 0 });
      symptom = `${cmd} writes only ${f * 4} KB but each batch takes seconds; CPU is nearly idle.`;
      break;
    }
    case "idle": {
      const port = r.pick([80, 8080, 8443, 9000]);
      calls.push(
        ok("socket", "AF_INET, SOCK_STREAM|SOCK_NONBLOCK, IPPROTO_TCP", "3", r),
        ok("setsockopt", "3, SOL_SOCKET, SO_REUSEADDR, [1], 4", "0", r),
        ok("bind", `3, {sa_family=AF_INET, sin_port=htons(${port}), sin_addr=inet_addr("0.0.0.0")}, 16`, "0", r),
        ok("listen", "3, 128", "0", r),
        ok("epoll_create1", "EPOLL_CLOEXEC", "4", r),
        ok("epoll_ctl", "4, EPOLL_CTL_ADD, 3, {events=EPOLLIN, data={u32=3}}", "0", r),
        { name: "epoll_wait", args: "4, [], 128, -1", ret: null, dur: 0 },
      );
      symptom = `Someone paged: ${cmd} "hangs" in the strace. Nothing is connecting to it right now.`;
      break;
    }
    case "emfile": {
      calls.push(
        ok("openat", `AT_FDCWD, "/var/spool/${cmd}/job-1.dat", O_RDONLY`, "3", r),
        ok("openat", `AT_FDCWD, "/var/spool/${cmd}/job-2.dat", O_RDONLY`, "4", r),
        { name: "openat", args: "", ret: "", dur: 0, omitted: 1017 },
        ok("openat", `AT_FDCWD, "/var/spool/${cmd}/job-1020.dat", O_RDONLY`, "1023", r),
        fail("openat", `AT_FDCWD, "/var/spool/${cmd}/job-1021.dat", O_RDONLY`, "EMFILE", r),
        ...errExit(`${cmd}: too many jobs`, r),
      );
      symptom = `${cmd} fails after processing about a thousand jobs; a restart fixes it for a while.`;
      break;
    }
    case "spin": {
      const n = r.int(2, 9) * 100000;
      calls.push(
        ok("socket", "AF_INET, SOCK_STREAM|SOCK_NONBLOCK, IPPROTO_TCP", "5", r),
        fail("connect", '5, {sa_family=AF_INET, sin_port=htons(9000), sin_addr=inet_addr("10.0.3.14")}, 16', "EINPROGRESS", r),
        { name: "recvfrom", args: `5, ${hex(r)}, 4096, 0, NULL, NULL`, ret: "-1", errno: "EAGAIN", dur: n * 0.0000003, repeat: n },
      );
      symptom = `${cmd} is at 100% of one CPU while doing nothing visible.`;
      break;
    }
    case "enomem": {
      calls.push(
        fail("mmap", "NULL, 17179869184, PROT_READ|PROT_WRITE, MAP_PRIVATE|MAP_ANONYMOUS, -1, 0", "ENOMEM", r),
        ...errExit(`${cmd}: out of memory`, r),
      );
      symptom = `${cmd} aborts at start even though \`free\` shows plenty of RAM.`;
      break;
    }
  }
  const command = `strace -T ${cmd}`;
  return { kind, seed, command, symptom, calls };
}

/** A trace of the given kind; `seed` varies the paths, hosts, counts and addresses. */
export function makeTrace(kind: DiagId, seed: number): Trace {
  return build(kind, seed);
}

export interface Finding {
  id: DiagId;
  /** index into `calls` of the line that proves it */
  line: number;
}

const isCall = (c: Call) => !c.omitted;
const times = (c: Call) => c.repeat ?? 1;

/** Every diagnosis the trace supports. A well-formed trace supports exactly one. */
export function findings(calls: readonly Call[]): Finding[] {
  const out: Finding[] = [];
  const last = calls.length - 1;
  const total = calls.filter(isCall).reduce((s, c) => s + c.dur, 0);
  const idx = (f: (c: Call, i: number) => boolean) => calls.findIndex((c, i) => isCall(c) && f(c, i));
  const exitNonZero = calls.some((c) => c.name === "exit_group" && c.args !== "0");

  // ENOENT only counts when the missing path is not the harmless ld.so.preload probe
  let i = idx((c) => c.errno === "ENOENT" && c.name.startsWith("open") && !c.args.includes("ld.so.preload"));
  if (i >= 0 && exitNonZero) out.push({ id: "enoent", line: i });
  i = idx((c) => c.errno === "EACCES");
  if (i >= 0) out.push({ id: "eacces", line: i });
  i = idx((c) => c.name === "futex" && c.ret === null && c.args.includes("FUTEX_WAIT"));
  if (i === last && i >= 0) out.push({ id: "lockwait", line: i });
  i = idx((c) => c.name === "connect" && c.errno === "ECONNREFUSED");
  if (i >= 0) out.push({ id: "refused", line: i });
  i = idx((c) => c.name === "read" && c.ret === "1" && times(c) >= 1000 && /, 1$/.test(c.args));
  if (i >= 0) out.push({ id: "tinyreads", line: i });
  const fs = calls.map((c, k) => ({ c, k })).filter((x) => x.c.name === "fsync");
  const fsT = fs.reduce((s, x) => s + x.c.dur, 0);
  if (fs.length >= 2 && total > 0 && fsT / total > 0.6) out.push({ id: "fsync", line: fs.reduce((b, x) => (x.c.dur > calls[b]!.dur ? x.k : b), fs[0]!.k) });
  i = idx((c) => c.name === "epoll_wait" && c.ret === null && /, -1$/.test(c.args));
  if (i === last && i >= 0 && calls.some((c) => c.name === "listen")) out.push({ id: "idle", line: i });
  i = idx((c) => c.errno === "EMFILE");
  if (i >= 0) out.push({ id: "emfile", line: i });
  i = idx((c) => (c.name === "recvfrom" || c.name === "read") && c.errno === "EAGAIN" && times(c) >= 1000);
  if (i >= 0 && !calls.some((c) => /^(epoll_wait|poll|ppoll|select|pselect6)$/.test(c.name))) out.push({ id: "spin", line: i });
  i = idx((c) => c.name === "mmap" && c.errno === "ENOMEM");
  if (i >= 0) out.push({ id: "enomem", line: i });
  return out;
}

/** The single diagnosis, or null when the trace is ambiguous or shows nothing. */
export function diagnose(calls: readonly Call[]): Finding | null {
  const f = findings(calls);
  return f.length === 1 ? f[0]! : null;
}

// ---- questions ----

export interface StraceQuestion {
  trace: Trace;
  options: DiagId[];
  answer: DiagId;
}

/** Four options (the right one plus three others), in a seeded order. */
export function makeQuestion(kind: DiagId, seed: number): StraceQuestion {
  const trace = makeTrace(kind, seed);
  const d = diagnose(trace.calls);
  if (!d) throw new Error(`trace ${kind}/${seed} is ambiguous`);
  const r = rng(seed * 31 + 5);
  const others = r.shuffle(DIAG_IDS.filter((x) => x !== d.id)).slice(0, 3);
  return { trace, options: r.shuffle([d.id, ...others]), answer: d.id };
}

export const gradeStrace = (q: StraceQuestion, picked: DiagId): boolean => q.answer === picked;
