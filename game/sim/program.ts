/**
 * A program as a running process sees it: where C objects live, what takes
 * space in the executable, how deep a stack goes, what descriptors share, and
 * how pending signals are counted. Linux on x86-64, GCC or Clang defaults.
 */
export type Section = "text" | "rodata" | "data" | "bss" | "heap" | "stack";

export type CObject =
  | { kind: "function" }
  /** a string literal, or a const object at file scope with no run-time relocation */
  | { kind: "constant" }
  /** file scope or `static`: `init` is true when the initialiser has a non-zero byte */
  | { kind: "static"; init: boolean }
  | { kind: "local" }
  | { kind: "malloc" };

export function sectionOf(o: CObject): Section {
  switch (o.kind) {
    case "function":
      return "text";
    case "constant":
      return "rodata";
    case "static":
      return o.init ? "data" : "bss";
    case "local":
      return "stack";
    case "malloc":
      return "heap";
  }
}

/** Bytes a static object adds to the executable file: .bss records only a size. */
export const fileBytes = (bytes: number, init: boolean) => (sectionOf({ kind: "static", init }) === "bss" ? 0 : bytes);

/** How many whole frames fit in a stack of `stackBytes`. */
export const maxFrames = (stackBytes: number, frameBytes: number) => Math.floor(stackBytes / frameBytes);

/**
 * Descriptors point at open file descriptions, which hold the offset. `open`
 * makes a new description; `dup` and `fork` share the existing one.
 */
export type FdOp = { op: "open"; fd: string } | { op: "dup"; from: string; fd: string } | { op: "read"; fd: string; bytes: number };

/** The offset each descriptor would read from next. A forked child's copy is a `dup`. */
export function offsetsAfter(ops: readonly FdOp[]): Record<string, number> {
  const files = new Map<string, { offset: number }>();
  const get = (fd: string) => {
    const f = files.get(fd);
    if (!f) throw new Error(`bad descriptor ${fd}`);
    return f;
  };
  for (const o of ops) {
    if (o.op === "open") files.set(o.fd, { offset: 0 });
    else if (o.op === "dup") files.set(o.fd, get(o.from));
    else get(o.fd).offset += o.bytes;
  }
  return Object.fromEntries([...files].map(([fd, f]) => [fd, f.offset]));
}

/**
 * Handler runs after a blocked signal is sent `sent` times and then unblocked.
 * A standard signal is only marked pending; a real-time signal queues each one.
 */
export const deliveries = (sent: number, realtime: boolean) => (realtime ? sent : Math.min(sent, 1));

/**
 * Shell redirections, applied left to right as the shell does them. `>` points
 * a descriptor at a newly opened file; `n>&m` is dup2(m, n), which copies where
 * `m` points at that moment.
 */
export type Redirect = { fd: number; file: string } | { fd: number; dupOf: number };

/** Where descriptors 0, 1 and 2 (and any others named) end up, starting on the terminal. */
export function redirected(ops: readonly Redirect[]): Record<number, string> {
  const table: Record<number, string> = { 0: "terminal", 1: "terminal", 2: "terminal" };
  for (const o of ops) {
    if ("file" in o) table[o.fd] = o.file;
    else {
      const target = table[o.dupOf];
      if (target === undefined) throw new Error(`bad descriptor ${o.dupOf}`);
      table[o.fd] = target;
    }
  }
  return table;
}

/** Exited children still unreaped when a SIGCHLD handler calls waitpid() only once per run. */
export const zombiesAfterOneWait = (exitedWhileBlocked: number) => exitedWhileBlocked - deliveries(exitedWhileBlocked, false);
