import type { Mcq } from "./demo";
import type { Question } from "@/game/engine/question";
import type { MoveType } from "@/game/engine/types";
import { faultAroundFaults, numaAvgNs, oomBadness, submitSyscalls } from "@/game/sim/modern";

/**
 * Gym 10, "Modern Linux internals": six boss questions plus the authored
 * pool (as of December 2026, see docs/FRESHNESS.md). Numbers come from
 * `game/sim/modern.ts`; every key is re-checked in tests/linuxGym.test.ts.
 */
const mv = (name: string, type: MoveType, power: number) => ({ name, type, power });

export const LINUX_BOSS: Mcq[] = [
  {
    id: "lx-cache-hit",
    prompt: "A process read()s a file block, and a second later reads the same block again. Where does the second read get its data?",
    options: ["From the CPU's TLB", "From the swap area", "From the page cache in RAM, with no disk access", "From the disk again, because read() bypasses the cache"],
    answer: 2,
    explain: "Buffered reads go through the page cache. The first read fills a cached page from the disk; the second finds it by (file, offset) and just copies it to the user buffer. Only O_DIRECT skips the cache.",
    move: mv("Cache Hit", "memory", 30),
  },
  {
    id: "lx-mmap-copy",
    prompt: "What does reading a file through mmap() save compared with read()?",
    options: ["Every page fault", "The need for a file descriptor", "The disk access: mmap files are always in RAM", "The copy from the page cache into a user buffer: the process reads the cache pages directly"],
    answer: 3,
    explain: "read() copies from the page cache into your buffer. mmap() maps the page-cache pages themselves into your address space, so you read them in place after a (minor or major) page fault. The disk is touched only if the page is not cached yet.",
    move: mv("Map Strike", "memory", 32),
  },
  {
    id: "lx-oom-exempt",
    prompt: "A daemon has /proc/<pid>/oom_score_adj set to -1000. What does that mean for the OOM killer?",
    options: ["It is never chosen as a victim", "It may use unlimited memory without limits", "Its memory is swapped out first", "It is always the first victim"],
    answer: 0,
    explain: "-1000 is the minimum adjustment: the task is exempt from OOM killing. +1000 does the opposite, adding as much badness as all of memory so the task dies first. Exempting a daemon can make a different, more useful process die instead, so use it sparingly.",
    move: mv("Badness Strike", "memory", 34),
  },
  {
    id: "lx-ebpf-maps",
    prompt: "How does an eBPF program in the kernel hand data to a user-space program, or keep state between events?",
    options: ["It writes to the screen directly", "Through eBPF maps (hash tables, arrays, ring buffers) shared with user space", "By calling fork()", "It cannot: eBPF programs are stateless"],
    answer: 1,
    explain: "Maps are kernel-owned data structures that the eBPF program reads and writes and user space accesses through the bpf() system call. Per-event state, counters and histograms live there, and a ring buffer map streams events out to user space.",
    move: mv("Map Lookup", "process", 36),
  },
  {
    id: "lx-numa-balance",
    prompt: "What does automatic NUMA balancing do?",
    options: ["It doubles the page size", "It splits every process in two, one per node", "It samples page accesses and migrates tasks or pages so threads run near the memory they use", "It turns off remote memory"],
    answer: 2,
    explain: "The kernel periodically unmaps ranges to catch NUMA hinting faults, learns which node touches which pages, then moves the task toward its memory or the pages toward the task. It costs some CPU, which is why latency-critical services often pin threads and memory explicitly instead.",
    move: mv("Node Hop", "memory", 36),
  },
  {
    id: "lx-epoll-cost",
    prompt: "A server watches 50,000 sockets and 10 are ready. How does epoll_wait() scale?",
    options: ["Always with a fixed 1,024", "It must be called once per descriptor", "With the 50,000 watched descriptors, like poll()", "With the 10 ready ones: the kernel keeps a ready list and returns only those"],
    answer: 3,
    explain: "poll and select make the kernel (and the caller) scan the whole set on every call. epoll registers interest once; wakeup callbacks add ready descriptors to a list, and epoll_wait returns just that list. That is why epoll's per-call cost follows the ready count, not the watched count.",
    move: mv("Ready List", "io", 38),
  },
];

export const LINUX_EXTRA: Question[] = [
  {
    id: "lx-write-return",
    prompt: "write() returns success for a file on a normal file system. Is the data safely on disk?",
    options: ["Not necessarily: it is in the page cache as dirty pages until writeback or fsync()", "Only if the file is opened read-only", "Yes, but only on SSDs", "Yes, write() waits for the disk"],
    answer: 0,
    explain: "A buffered write() copies the data into dirty page-cache pages and returns. The flusher threads write them out later (after about 30 seconds, or when dirty memory crosses the background threshold). A program that must survive a crash calls fsync() (and syncs the directory for a new file).",
    move: mv("Dirty Page", "storage", 32),
  },
  {
    id: "lx-swappiness",
    prompt: "What does raising vm.swappiness do?",
    options: ["Doubles the size of RAM", "Makes the kernel more willing to reclaim anonymous (swappable) pages instead of file cache", "Makes swap faster", "Disables the page cache"],
    answer: 1,
    explain: "swappiness weighs reclaiming anonymous memory (needs swap) against dropping file pages. The default is 60; since Linux 5.8 the range is 0 to 200. It does not turn swap off at 0: the kernel can still swap under real pressure. Workloads with a big hot file cache often lower it.",
    move: mv("Swap Bias", "memory", 32),
  },
  {
    id: "lx-kswapd",
    prompt: "Free memory in a zone falls below the low watermark. What happens first?",
    options: ["The kernel reboots", "The OOM killer runs at once", "kswapd wakes and reclaims in the background", "All processes freeze"],
    answer: 2,
    explain: "kswapd reclaims in the background until free pages reach the high watermark. Only when an allocation cannot be served and free memory is down near the min watermark does the allocating task do direct reclaim itself (which shows up as latency), and the OOM killer is the last resort when reclaim cannot free enough.",
    move: mv("Background Sweep", "memory", 34),
  },
  {
    id: "lx-reclaimable",
    kind: "multi",
    prompt: "Which pages can the kernel reclaim under memory pressure WITHOUT using swap? Pick all.",
    options: ["Clean page-cache pages of a file", "Clean pages of a shared library mapped read-only", "Anonymous heap pages of a running process", "Dirty page-cache pages that have not been written back yet"],
    answers: [0, 1],
    explain: "Clean file-backed pages can be dropped and re-read from the file later. Anonymous heap pages have no file behind them, so they need swap. Dirty pages must be written back first, so they are not free to drop immediately.",
    move: mv("Drop Clean", "memory", 36),
  },
  {
    id: "lx-private-cow",
    prompt: "A process mmap()s a file with MAP_PRIVATE and writes to the mapped memory. What happens to the file?",
    options: ["The process is killed", "The file is truncated", "The file is changed immediately", "The write triggers copy-on-write: the process gets a private copy of the page and the file is unchanged"],
    answer: 3,
    explain: "MAP_PRIVATE is a copy-on-write mapping: the first write copies the page, and only this process sees the change. MAP_SHARED writes go to the shared page-cache page and reach the file (after writeback or msync).",
    move: mv("Private Copy", "memory", 34),
  },
  {
    id: "lx-readahead",
    prompt: "A program reads a file sequentially with small read() calls. Why is it usually fast even on a cold cache?",
    options: ["The kernel detects the pattern and reads ahead, so later pages are already cached when asked for", "read() always loads the whole file", "The disk is always faster than RAM", "The CPU prefetches disk blocks"],
    answer: 0,
    explain: "Readahead notices sequential access and issues I/O for the next pages in advance, growing the window as the pattern continues. Random access defeats it, which is one reason madvise() hints (MADV_SEQUENTIAL, MADV_RANDOM) exist.",
    move: mv("Look Ahead", "storage", 32),
  },
  {
    id: "lx-cgroup-high",
    prompt: "A cgroup's memory use goes above memory.high but is below memory.max. What happens?",
    options: ["Its processes are killed at once", "It is throttled and made to reclaim, but not killed for this reason alone", "Nothing, memory.high is only a label", "Its processes move to the root cgroup"],
    answer: 1,
    explain: "memory.high is a soft ceiling: crossing it makes the cgroup's tasks do reclaim and slows their allocations. memory.max is the hard limit: if reclaim cannot keep usage under it, the cgroup's own OOM handling kills a task inside it.",
    move: mv("Soft Ceiling", "memory", 36),
  },
  {
    id: "lx-epoll-edge",
    prompt: "In edge-triggered mode (EPOLLET), what must a handler do once epoll reports a socket as readable?",
    options: ["Call epoll_ctl to re-arm after every byte", "Read once, then wait: epoll will remind it", "Read until read() returns EAGAIN (with the socket non-blocking), or data can be left unread with no further event", "Close the socket"],
    answer: 2,
    explain: "Edge-triggered mode reports a change, not a state: if you leave data in the buffer you may never be told about it again. Drain until EAGAIN, and use non-blocking descriptors so the last read does not block. Level-triggered mode (the default) keeps reporting while data remains.",
    move: mv("Drain Loop", "io", 38),
  },
  {
    id: "lx-thp-modes",
    prompt: "/sys/kernel/mm/transparent_hugepage/enabled is set to `madvise`. When does a region get huge pages?",
    options: ["Never", "Only for the kernel's own memory", "For all anonymous memory", "Only for regions the application marks with madvise(MADV_HUGEPAGE)"],
    answer: 3,
    explain: "always gives huge pages wherever possible, never turns them off, and madvise limits them to regions that opt in. Many databases and latency-sensitive services pick madvise or never to avoid compaction stalls and memory bloat. Multi-size THP (mTHP, merged in Linux 6.8) adds sizes between 4 KiB and 2 MiB.",
    move: mv("Opt-in Huge", "memory", 36),
  },
  {
    id: "lx-ebpf-attach",
    kind: "order",
    prompt: "Put the life of an eBPF tracing program in order.",
    steps: [
      "The program is compiled to eBPF bytecode",
      "A loader calls the bpf() system call to load it",
      "The verifier checks it for bounded loops, safe memory access and allowed helpers",
      "The kernel JIT-compiles the accepted program to native code",
      "It is attached to a hook such as a tracepoint, and runs on each event",
    ],
    explain: "Compile, load through bpf(), verify, JIT, attach. The verifier is what lets untrusted-looking code run in the kernel without crashing it; if it rejects the program, nothing is attached.",
    move: mv("Verified Probe", "process", 36),
  },
  {
    id: "lx-read-miss",
    kind: "order",
    prompt: "Put a buffered read() that misses the page cache in order.",
    steps: [
      "The process calls read() and traps into the kernel",
      "The kernel looks up the file page in the page cache and finds nothing",
      "It allocates a page and submits a block read to the disk",
      "The process sleeps until the disk interrupt marks the page up to date",
      "The kernel copies the data to the user buffer and read() returns",
    ],
    explain: "Syscall, cache lookup miss, allocate and submit I/O, sleep until the device's interrupt, then copy out. A hit would skip the middle three steps, which is why cached reads are orders of magnitude faster.",
    move: mv("Cache Miss", "storage", 34),
  },
  {
    id: "lx-num-uring",
    kind: "numeric",
    prompt: "256 reads are queued and io_uring submits 32 per io_uring_enter. How many submission syscalls?",
    answer: submitSyscalls(256, "io_uring", 32),
    unit: "calls",
    explain: "256 / 32 = 8 calls, instead of 256 read() calls. Batching is where io_uring saves its mode switches.",
    move: mv("Batch Submit", "io", 34),
  },
  {
    id: "lx-num-faultaround",
    kind: "numeric",
    prompt: "With the default 64 KiB fault-around, how many minor faults does reading 64 consecutive cached 4 KiB file pages of an mmap take (window-aligned start)?",
    answer: faultAroundFaults(64),
    unit: "faults",
    explain: "One fault maps 16 pages, so 64 / 16 = 4 faults instead of 64.",
    move: mv("Window Map", "memory", 32),
  },
  {
    id: "lx-num-oom",
    kind: "numeric",
    prompt: "Total memory is 1,000,000 pages. A process has 300,000 resident, 0 swapped and 600 page-table pages, with oom_score_adj +500. What are its OOM badness points?",
    answer: oomBadness({ rssPages: 300_000, swapPages: 0, pgtablePages: 600, adj: 500 }, 1_000_000) ?? -1,
    unit: "points",
    explain: "300,000 + 0 + 600 = 300,600, plus 500 × 1,000,000 / 1000 = 500,000, so 800,600. A positive adjustment makes the process far more likely to be chosen.",
    move: mv("Badness Strike", "memory", 36),
  },
  {
    id: "lx-num-numa",
    kind: "numeric",
    prompt: "Local memory takes 100 ns and remote memory 160 ns. A thread's accesses are 80% local. What is the average latency in ns?",
    answer: numaAvgNs(80, 100, 160),
    unit: "ns",
    explain: "0.8 × 100 + 0.2 × 160 = 112 ns. Moving the thread or its pages so that 100% is local would bring it to 100 ns.",
    move: mv("Node Hop", "memory", 34),
  },
];
