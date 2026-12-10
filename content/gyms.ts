import type { MoveType } from "@/game/engine/types";

/**
 * The gyms of the region, one per curriculum chapter (ROADMAP §2). They
 * are cleared in order: beating a gym's boss earns its badge and opens the
 * next gym on the map.
 */
export interface Gym {
  id: string;
  /** 1-based order on the map */
  n: number;
  name: string;
  /** curriculum chapter title */
  chapter: string;
  type: MoveType;
  topics: string[];
  boss: { name: string; blurb: string };
  /** the gym's trainer creature, fought before the boss (gyms with trainer battles only) */
  trainer?: {
    name: string;
    blurb: string;
    /** after a first win, "<NAME> {retreats}. One more battle before …" */
    retreats: string;
    /** when the questions run out, "<NAME> {holdsOn}… You ran out of questions." */
    holdsOn: string;
  };
  badge: string;
  /** roof / badge colour ramp, dark → light */
  ramp: [string, string, string, string];
}

export const GYMS: Gym[] = [
  {
    id: "basics",
    n: 1,
    name: "Bootstrap Gym",
    chapter: "OS basics",
    type: "io",
    topics: ["Kernel vs user mode", "System calls", "Interrupts and traps", "Kernel designs", "Booting"],
    boss: { name: "Trapjaw", blurb: "A gatekeeper that snaps shut on every illegal instruction and drags it into kernel mode." },
    trainer: { name: "Syscallow", blurb: "A courier swallow that flies requests from user mode to the kernel. The wax seal on its letter is the system-call number.", retreats: "flaps back to its perch", holdsOn: "is still flying" },
    badge: "Boot Badge",
    ramp: ["#3b2a6e", "#5b49a8", "#8a7ad8", "#c4b8ff"],
  },
  {
    id: "processes",
    n: 2,
    name: "Fork Grove Gym",
    chapter: "Processes and threads",
    type: "process",
    topics: ["PCB and process states", "Context switch", "fork / exec / wait", "Threads", "IPC"],
    boss: { name: "Hydrafork", blurb: "Every head it loses calls fork(). Count the children before they count you." },
    trainer: { name: "Forkupine", blurb: "A grove porcupine whose quills split in two at every tip. Each new quill gets a PID tag of its own: the parent's fork() returns that number, the quill's returns 0.", retreats: "curls up under its quills", holdsOn: "is still bristling" },
    badge: "Fork Badge",
    ramp: ["#0f5a55", "#178f84", "#3cc9b5", "#9af2e2"],
  },
  {
    id: "scheduling",
    n: 3,
    name: "Clocktower Gym",
    chapter: "CPU scheduling",
    type: "scheduler",
    topics: ["Criteria and FCFS", "SJF and SRTF", "Priority and aging", "Round Robin", "MLFQ"],
    boss: { name: "Chronogolem", blurb: "A golem of gears that hands out time slices, and takes them back on the tick." },
    trainer: { name: "Tortick", blurb: "A slow tortoise whose shell is a clock face cut into four time slices. Its hand moves one slice per tick, and only the job in the lit slice may run: everyone gets a turn, nobody gets two in a row.", retreats: "pulls back into its shell", holdsOn: "is still ticking" },
    badge: "Quantum Badge",
    ramp: ["#7a3d0c", "#b8641a", "#e89a2c", "#ffd77a"],
  },
  {
    id: "sync",
    n: 4,
    name: "Mutex Marsh Gym",
    chapter: "Synchronization",
    type: "sync",
    topics: ["Race conditions", "Peterson's algorithm", "Mutexes and semaphores", "Monitors", "Classic problems"],
    boss: { name: "Mutexa", blurb: "A lock-serpent coiled round the critical section. Only one may pass at a time." },
    trainer: { name: "Semafrog", blurb: "A marsh frog with a railway signal on its head and three lamps on its belly, one per free permit. Every wait() puts a lamp out; at none the arm drops to STOP and the next caller has to sleep until someone signals.", retreats: "hops back into the reeds", holdsOn: "is still croaking" },
    badge: "Lock Badge",
    ramp: ["#6a1a52", "#a02a7c", "#e05aa8", "#ffaedb"],
  },
  {
    id: "deadlocks",
    n: 5,
    name: "Gridlock Gym",
    chapter: "Deadlocks",
    type: "sync",
    topics: ["Coffman conditions", "Resource-allocation graphs", "Prevention and avoidance", "Banker's algorithm", "Recovery"],
    boss: { name: "Deadlocrab", blurb: "Each claw holds what the other one wants. Neither will ever let go." },
    trainer: { name: "Cyclowl", blurb: "A round owl with a ring of wait-for arrows chasing round in each eye. One talon clamps a key it will never release while the other reaches for the next: hold and wait, round and round.", retreats: "flutters up into the rafters", holdsOn: "is still staring" },
    badge: "Banker Badge",
    ramp: ["#6e1414", "#a82a20", "#e0533a", "#ff9c7a"],
  },
  {
    id: "memory",
    n: 6,
    name: "Heap Harbor Gym",
    chapter: "Memory management",
    type: "memory",
    topics: ["Contiguous allocation", "Fragmentation", "Paging and address translation", "TLB and EAT", "Segmentation"],
    boss: { name: "Heapotamus", blurb: "It swallows whole blocks and leaves the gaps behind." },
    trainer: { name: "Pagolin", blurb: "A stout pangolin armoured in a tiled page table: every square plate maps to a frame, and one glows gold, the page it is translating right now. The tan belly is the only part that is not mapped.", retreats: "rolls off along the dock", holdsOn: "is still glowing" },
    badge: "Frame Badge",
    ramp: ["#173c78", "#2a62b8", "#4f93e8", "#a6d0ff"],
  },
  {
    id: "virtual",
    n: 7,
    name: "Swapwood Gym",
    chapter: "Virtual memory",
    type: "memory",
    topics: ["Demand paging", "FIFO, LRU, Optimal, Clock", "Belady's anomaly", "Thrashing", "Working sets"],
    boss: { name: "Thrashmoth", blurb: "Drawn to the light of a full frame table, it faults faster than you can swap." },
    trainer: { name: "Swaploth", blurb: "A drowsy sloth that keeps its working set in its lap as a stack of page cards. Every beat it lifts the top card away, the victim page going out to disk, and slides a fresh one in. Its heavy lids are the only thing that never page-faults.", retreats: "drifts off into the branches", holdsOn: "is still holding the stack" },
    badge: "Victim Badge",
    ramp: ["#3a1c6e", "#5e32a8", "#9466e0", "#d2b8ff"],
  },
  {
    id: "storage",
    n: 8,
    name: "Platter Peak Gym",
    chapter: "Storage and file systems",
    type: "storage",
    topics: ["File allocation", "Inodes", "Journaling", "RAID levels", "Disk scheduling"],
    boss: { name: "Diskraken", blurb: "Its tentacles sweep the platters: SCAN to the end, then all the way back." },
    trainer: { name: "Seekmole", blurb: "A near-blind mole that wears a spinning disk platter on its belly. A red read-head arm sweeps in and out across the tracks and the mole twitches its snout after it: seek, settle, read. Ask for the farthest cylinder first and it still takes the long way round.", retreats: "burrows back into the mound", holdsOn: "is still seeking" },
    badge: "Inode Badge",
    ramp: ["#2c4a14", "#4a7a1e", "#7cb83a", "#c4ec7a"],
  },
  {
    id: "interview",
    n: 9,
    name: "Kernel Summit",
    chapter: "Interview gauntlet",
    type: "process",
    topics: ["Process vs thread", "Page faults", "Mutex vs semaphore", "malloc and copy-on-write", "epoll"],
    boss: { name: "Kernelord", blurb: "The final interviewer. It has heard every answer, and it wants to know why." },
    badge: "Root Badge",
    ramp: ["#5a4410", "#9a7418", "#d8a828", "#fff0a0"],
  },
  {
    id: "linux",
    n: 10,
    name: "Ringwind Gym",
    chapter: "Modern Linux internals",
    type: "io",
    topics: ["Page cache and mmap", "Reclaim and the OOM killer", "NUMA and huge pages", "eBPF and sched_ext", "epoll and io_uring"],
    boss: { name: "Ringwyrm", blurb: "A wyrm coiled in two shared rings: it submits a hundred requests in one breath, and the answers come back out of order." },
    trainer: { name: "Epollet", blurb: "A chameleon whose eye turrets swivel on their own, one per watched descriptor. It never polls them one by one: it curls its ringed tail and waits until the kernel says which eye saw something move.", retreats: "slips back into the reeds", holdsOn: "is still watching" },
    badge: "Ring Badge",
    ramp: ["#0e4a5c", "#1a7a94", "#38b4d2", "#9ae6f5"],
  },
  {
    id: "lockfree",
    n: 11,
    name: "Fence Foundry Gym",
    chapter: "Memory model and lock-free",
    type: "io",
    topics: ["Memory ordering", "Cache coherence and false sharing", "CAS and ABA", "RCU and hazard pointers", "Futex"],
    boss: { name: "Fencemantis", blurb: "A mantis whose two scythe arms are the halves of a fence: nothing crosses between them out of order, and it strikes whenever a compare-and-swap loses." },
    trainer: {
      name: "Casbee",
      blurb: "A round bee whose banded abdomen is one cache line. It stings only if the value is still the one it remembers, and otherwise circles back and tries again.",
      retreats: "buzzes back to its hive",
      holdsOn: "is still circling",
    },
    badge: "Fence Badge",
    ramp: ["#3a1c66", "#6a44a0", "#a070e0", "#e0c8ff"],
  },
  {
    id: "isolation",
    n: 12,
    name: "Sandbox Citadel Gym",
    chapter: "Isolation and OS security",
    type: "io",
    topics: ["seccomp", "Capabilities", "Namespaces and container escapes", "Meltdown, Spectre and KASLR", "MAC, secure boot and the TPM"],
    boss: { name: "Sandwraith", blurb: "A hooded phantom in three nested cloaks, one per namespace, with a barred chest that filters every call. Its great key opens only what a rule names." },
    trainer: {
      name: "Capfox",
      blurb: "A small teal fox carrying a capability badge and a padlock on its tail. It holds only the few powers it was handed, and drops the rest before it acts.",
      retreats: "slips back into its sandbox",
      holdsOn: "is still holding its badge",
    },
    badge: "Sandbox Badge",
    ramp: ["#0e3a3a", "#1f7068", "#3ab0a0", "#9ff0dc"],
  },
];

/** The gym whose card also links to the timed mock interview (`/interview`). */
export const MOCK_INTERVIEW_GYM = "interview";
