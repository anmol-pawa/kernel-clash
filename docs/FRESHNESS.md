# Freshness log (Linux facts)

Linux-specific claims in `content/` are checked against current kernel documentation. Stamp: **as of October 2026**.

| Area | Status | Notes |
|---|---|---|
| Fair scheduler | Fixed | Mainline switched from CFS to EEVDF in 6.6. Textbook CFS (red-black tree on vruntime) stays as "classic" in `sched-cfs` and `ivx-cfs-vruntime`; `ivx-eevdf-pick` covers lag, eligibility and virtual deadline. The nice-to-weight table is shared by both. |
| I/O schedulers | Fixed | mq-deadline, BFQ, Kyber and none (the old CFQ, noop and legacy deadline are gone). |
| cgroups | Checked | Lessons describe cgroup v2's single tree. |
| io_uring, epoll | Checked | Ring-based submission/completion described correctly. |
| sched_ext | Added | Mainline since 6.12; BPF-defined scheduler with a watchdog fallback to the fair class (`ml-sched-ext`). |
| PSI | Added | Linux 4.20; `some` vs `full` stall time, not usage (`ml-psi-meaning`). |
| eBPF | Added | Verifier safety checks, JIT; loading needs privileges such as CAP_BPF (`ml-ebpf-verifier`). |
| MGLRU | Added | Mainline since 6.1; generations instead of active/inactive only (`ml-mglru`). Textbook LRU/clock kept as the concept. |
| Folios | Added | Introduced in 5.16; contiguous page groups as one unit (`ml-folio`). |
| Transparent huge pages | Added | `always`/`madvise`/`never`, compaction stalls; lesson text already mentions the latency cost (`ml-thp-madvise`). |
| EEVDF, io_uring, cgroup v2, PSI | Added (7.3) | Lessons `modern-eevdf`, `modern-iouring`, `modern-cgroup-psi` and 15 `mt-*` questions backed by `game/sim/modern.ts`. Custom slices via `sched_attr.sched_runtime` (6.12+, a suggestion clamped by the kernel); io_uring SQ rounded to a power of two, CQ defaults to 2x. Checked against LWN, heise and liburing docs, October 2026. |
| Gym 10 content | Added (9.1a) | `content/linux*.ts`, `game/sim/modern.ts`: page cache and dirty ratios (defaults 10% / 20%), `fault_around_bytes` 64 KiB, kswapd/direct reclaim, swappiness 0-200 (5.8+), OOM badness formula and `oom_score_adj`, NUMA first-touch and balancing, THP modes and mTHP (6.8), eBPF verifier/maps, epoll vs io_uring. Written from kernel documentation knowledge, stamped "as of December 2026"; not yet re-checked against a live web search (no network search in this run). |
| Gym 11 content | Added (9.2a) | `content/lockfree*.ts`, `game/sim/lockfree.ts`: C++11 / Linux memory-model acquire-release (x86 TSO vs weaker ARM), MESI false sharing (64-byte lines; some Apple cores 128), CAS/ABA, lock-free vs wait-free, classic RCU grace periods (`synchronize_rcu`, `call_rcu`, SRCU for sleepable readers), hazard pointers, futex mutex fast path. Textbook-stable; written from standard documentation, not re-checked by live search this run (as of December 2026). |
| Gym 12 content | Added (9.3a) | `content/isolation*.ts`, `game/sim/isolation.ts`: seccomp-bpf (no_new_privs, filters inherited and stacked, most restrictive action wins, args are raw values), capabilities(7) execve formula, user-namespace `uid_map`, container-escape configs (privileged, docker.sock, CAP_SYS_ADMIN), runc 2019 and Dirty Pipe 2022 as examples, Meltdown/KPTI, Spectre v1/v2 mitigations, KASLR entropy, SELinux default-deny vs AppArmor paths, Secure Boot vs TPM measured boot. Written from standard documentation, not re-checked by live search this run (as of December 2026). |
| Not yet covered | Open | Multi-size THP (6.8+). |
