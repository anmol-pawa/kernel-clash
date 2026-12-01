import type { Lesson } from "./lessons";
import { faultAroundFaults, numaAvgNs, oomBadness } from "@/game/sim/modern";
import { waitCost } from "@/game/sim/ionet";

/**
 * Gym 10 lessons: modern Linux internals (as of December 2026). Original
 * wording; facts follow the kernel's documented behaviour (page cache, reclaim
 * and the OOM killer, NUMA and THP, eBPF, epoll). Every quick check is
 * re-solved in tests/linuxGym.test.ts. Registered with the gym in box 9.1c.
 */
const MOVE = { name: "Recall", type: "memory", power: 30 } as const;
const IMOVE = { name: "Recall", type: "io", power: 30 } as const;
const PMOVE = { name: "Recall", type: "process", power: 30 } as const;

export const LINUX_LESSONS: Lesson[] = [
  {
    id: "linux-pagecache",
    gym: "linux",
    title: "The page cache and mmap",
    pages: [
      {
        heading: "RAM as a file cache",
        body: [
          "Almost every buffered `read()` and `write()` goes through the page cache: file contents kept in RAM, one page per (file, offset). A hit is a memory copy; a miss allocates a page, queues block I/O and puts the caller to sleep until the disk interrupts.",
          "A `write()` only dirties a cached page and returns. Flusher threads write dirty pages out later: they start at `vm.dirty_background_ratio` of available memory (default 10%), and writers are throttled at `vm.dirty_ratio` (default 20%). Data is only durable after `fsync()`.",
        ],
      },
      {
        heading: "Mapping the cache",
        body: [
          "`mmap` maps those same cache pages into your address space, so you read the file in place, with no copy to a user buffer. The first touch of each page faults: a major fault if the page must be read from disk, a minor fault if it is cached and only needs mapping.",
          "To make cached mappings cheaper, a read fault maps a whole window of neighbouring cached pages (`fault_around_bytes`, 64 KiB by default, so 16 pages). `MAP_PRIVATE` writes copy the page first, so the file is untouched; `MAP_SHARED` writes reach the file through the cache.",
        ],
      },
    ],
    check: {
      id: "lesson-linux-faultaround",
      kind: "numeric",
      prompt: "A process reads 48 consecutive cached file pages through mmap, starting at a 16-page window boundary, with the default 64 KiB fault-around. How many minor faults?",
      answer: faultAroundFaults(48),
      unit: "faults",
      explain: "Each fault maps one 16-page window, so 48 / 16 = 3 faults rather than 48.",
      move: MOVE,
    },
  },
  {
    id: "linux-reclaim",
    gym: "linux",
    title: "Reclaim and the OOM killer",
    pages: [
      {
        heading: "Making room",
        body: [
          "When free memory drops below a zone's low watermark, the `kswapd` thread reclaims in the background. If an allocation still cannot be served, the allocating task reclaims directly, which is when applications feel it as a latency spike.",
          "Clean file pages are the cheapest victims: just drop them and re-read later. Anonymous pages (heap, stack) have no file, so they can only go to swap. `vm.swappiness` (0 to 200 since 5.8, default 60) sets how eagerly anonymous pages are taken compared with file pages. Since 6.1 many kernels also use the multi-generational LRU to pick victims by age generation.",
        ],
      },
      {
        heading: "When reclaim fails",
        body: [
          "If nothing can be freed, the OOM killer picks a victim by badness: resident pages plus swapped pages plus page-table pages, shifted by `oom_score_adj` times total memory over 1000. `-1000` exempts a task; `+1000` makes it the first choice.",
          "Inside a cgroup v2 limit the same logic runs for that cgroup alone: `memory.high` throttles and reclaims, and `memory.max` is the hard line that triggers a kill within the group. PSI memory pressure (`/proc/pressure/memory`) warns before it comes to that.",
        ],
      },
    ],
    check: {
      id: "lesson-linux-oom",
      kind: "numeric",
      prompt: "Total memory is 1,000,000 pages. A process has 200,000 resident pages, 50,000 swapped, 1,000 page-table pages and oom_score_adj 0. How many badness points?",
      answer: oomBadness({ rssPages: 200_000, swapPages: 50_000, pgtablePages: 1_000, adj: 0 }, 1_000_000) ?? -1,
      unit: "points",
      explain: "200,000 + 50,000 + 1,000 = 251,000. With adj 0 nothing is added or removed.",
      move: MOVE,
    },
  },
  {
    id: "linux-numa-thp",
    gym: "linux",
    title: "NUMA and huge pages",
    pages: [
      {
        heading: "Near and far memory",
        body: [
          "On a multi-socket server each CPU node has its own memory. A local access is faster than a remote one, and remote traffic also loads the inter-socket link. Linux places a page on the node of the thread that first touches it (first-touch), so a thread that initialises data and then moves to another node pays remote latency afterwards.",
          "Tools: `numactl` and `mbind` pin or interleave memory, `taskset` pins threads, and automatic NUMA balancing samples accesses and migrates tasks or pages by itself, at some CPU cost.",
        ],
      },
      {
        heading: "Fewer, bigger pages",
        body: [
          "A TLB entry covers one page, so 2 MiB huge pages reach 512 times more memory per entry than 4 KiB pages. Transparent huge pages (THP) do this automatically: `always`, `madvise` (only regions that opt in with `MADV_HUGEPAGE`) or `never`.",
          "The price is that compaction can stall an allocation, and a sparse region can waste memory. Many latency-sensitive services choose `madvise` or `never`. Linux 6.8 added multi-size THP, which allows sizes between 4 KiB and 2 MiB.",
        ],
        diagram: "hugepages",
      },
    ],
    check: {
      id: "lesson-linux-numa",
      kind: "numeric",
      prompt: "Local memory takes 80 ns and remote 140 ns. A thread's accesses are 90% local. Average latency in ns?",
      answer: numaAvgNs(90, 80, 140),
      unit: "ns",
      explain: "0.9 × 80 + 0.1 × 140 = 72 + 14 = 86 ns.",
      move: MOVE,
    },
  },
  {
    id: "linux-ebpf",
    gym: "linux",
    title: "eBPF and sched_ext",
    pages: [
      {
        heading: "Programs inside the kernel",
        body: [
          "eBPF lets you load small programs into the running kernel and attach them to hooks: tracepoints, kprobes, network packets (XDP), cgroups, security hooks. It powers tracing tools, load balancers and observability agents without writing a kernel module.",
          "A loader calls `bpf()`. The in-kernel verifier then proves the program is safe: no unbounded loops, every memory access in range, only helpers allowed for that program type. Accepted programs are JIT-compiled to native code. Loading needs privileges such as `CAP_BPF`.",
        ],
      },
      {
        heading: "Maps, and a scheduler in BPF",
        body: [
          "Programs keep state and talk to user space through maps (hash tables, arrays, ring buffers). With BTF and CO-RE a compiled program can adapt to different kernel struct layouts.",
          "sched_ext (mainline since Linux 6.12) lets a BPF program act as the CPU scheduler for tasks that opt in. A watchdog ejects a program that leaves runnable tasks starving and returns them to the fair scheduler. As of December 2026 it extends EEVDF's world; it does not replace it.",
        ],
      },
    ],
    check: {
      id: "lesson-linux-ebpf",
      prompt: "What stops a loaded eBPF program from crashing the kernel?",
      options: ["The verifier statically checks it before it is loaded", "It runs in a separate virtual machine with its own disk", "It is signed by the hardware", "It can only run in user space"],
      answer: 0,
      explain: "Before the program is accepted the verifier walks every path and rejects unsafe loops, out-of-range accesses and forbidden helper calls. It runs in kernel context afterwards, so the verifier is the safety net.",
      move: PMOVE,
    },
  },
  {
    id: "linux-events",
    gym: "linux",
    title: "epoll and io_uring in practice",
    pages: [
      {
        heading: "Readiness, level and edge",
        body: [
          "`epoll` keeps your interest list in the kernel. Wakeup callbacks put ready descriptors on a ready list, so `epoll_wait` costs what is ready, not what is watched. `poll` and `select` rescan the whole set on every call.",
          "Level-triggered mode (default) keeps reporting while data remains. Edge-triggered (`EPOLLET`) reports a change once, so you must drain with non-blocking reads until `EAGAIN`. Several threads waiting on one epoll set can all wake for one event; `EPOLLEXCLUSIVE` and `EPOLLONESHOT` exist to tame that.",
        ],
        diagram: "epoll",
      },
      {
        heading: "Completion rings",
        body: [
          "`io_uring` is completion-based: you queue operations in a shared submission ring, one `io_uring_enter` submits a batch, and results arrive in a completion ring. That also makes file I/O truly asynchronous, which epoll cannot do.",
          "Pick by workload: epoll is the simple, battle-tested way to serve many sockets; io_uring pays off for high-rate I/O and batching, at the cost of a larger, faster-changing interface that some sandboxes restrict.",
        ],
      },
    ],
    check: {
      id: "lesson-linux-epoll",
      kind: "numeric",
      prompt: "A server watches 20,000 descriptors and 7 are ready. How many descriptors does the caller scan after epoll_wait returns?",
      answer: waitCost("epoll", 20_000, 7).callerScan,
      unit: "fds",
      explain: "epoll_wait returns only the ready list, so the caller handles 7. A poll() call would return an array of all 20,000 to scan.",
      move: IMOVE,
    },
  },
];
