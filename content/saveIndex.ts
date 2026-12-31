// The ids the save, the region map and the trainer card need, without the text of
// the lessons and chains behind them: importing those catalogs from lib/save put
// all of it in the first load of every screen. tests/saveIndex.test.ts fails when
// this file and the catalogs disagree.

/** Lesson ids per gym, in reading order. */
export const LESSON_INDEX: Readonly<Record<string, readonly string[]>> = {
  basics: ["basics-modes", "basics-syscalls", "basics-interrupts", "basics-kernels", "basics-boot"],
  processes: ["processes-states", "processes-context", "processes-fork", "processes-threads", "processes-ipc"],
  scheduling: ["scheduling-fcfs", "scheduling-sjf", "scheduling-priority", "scheduling-rr", "scheduling-mlfq"],
  sync: ["sync-race", "sync-peterson", "sync-semaphores", "sync-monitors", "sync-classic"],
  deadlocks: ["deadlocks-coffman", "deadlocks-rag", "deadlocks-prevention", "deadlocks-banker", "deadlocks-recovery"],
  memory: ["memory-contiguous", "memory-paging", "memory-tables", "memory-tlb", "memory-segments"],
  virtual: ["virtual-demand", "virtual-replace", "virtual-belady", "virtual-thrash", "virtual-wss"],
  storage: ["storage-alloc", "storage-inode", "storage-journal", "storage-raid", "storage-disk"],
  interview: ["containers-namespaces", "containers-cgroups", "containers-overlayfs", "containers-vms", "containers-run", "virt-trap", "virt-paging", "virt-hypervisors", "atomics-cas", "atomics-order", "atomics-false-sharing", "atomics-futex", "alloc-freelist", "alloc-buddy", "alloc-slab", "alloc-hugepages", "io-models", "io-epoll", "io-servers", "io-zerocopy", "modern-eevdf", "modern-iouring", "modern-cgroup-psi", "image-layout", "image-linking", "image-fds", "image-signals"],
  linux: ["linux-pagecache", "linux-reclaim", "linux-numa-thp", "linux-ebpf", "linux-events"],
  lockfree: ["lf-order", "lf-cache", "lf-cas", "lf-rcu", "lf-futex"],
  isolation: ["iso-seccomp", "iso-caps", "iso-ns", "iso-spec", "iso-trust"],
};

export const LESSON_IDS: ReadonlySet<string> = new Set(Object.values(LESSON_INDEX).flat());

/** Interview follow-up chains, with the most points each can score (two per question). */
export const CHAIN_INDEX: readonly { id: string; max: number }[] = [
  { id: "ch-mutex", max: 6 },
  { id: "ch-pagefault", max: 6 },
  { id: "ch-thread", max: 6 },
  { id: "ch-deadlock", max: 6 },
  { id: "ch-forkexec", max: 6 },
  { id: "ch-vm", max: 6 },
  { id: "ch-sched", max: 6 },
  { id: "ch-io", max: 6 },
];
