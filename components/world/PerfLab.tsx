"use client";
import { Rich } from "@/components/ui/Rich";
import { LABS_DONE } from "@/lib/labs";
import { refreshAchievements } from "@/lib/save";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { sfx } from "@/game/audio/synth";
import { PERF_DIAGS, formatIostat, formatPerf, formatThreads, formatTop, formatVmstat, gradePerf, makePerfQuestion, type PerfId } from "@/game/sim/perfLab";

/** The ten scenarios, in a fixed order that does not follow the answer list. */
export const PERF_ORDER: readonly PerfId[] = ["disk", "cpu", "cache", "lock", "swap", "onethread", "runq", "idle", "kernel", "steal"];

const KEY = LABS_DONE.perf.key;

function Block({ title, lines, testid }: { title: string; lines: string[]; testid: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="font-pixel text-[8px] leading-4 text-[#5a5078]">{title}</p>
      <pre className="overflow-x-auto border-2 border-[#1a1430] bg-[#1a1430] p-2 font-mono text-[11px] leading-4 text-[#d8f0c8]" data-testid={testid} tabIndex={0}>
        {lines.map((l, i) => (
          <span key={i} className="block whitespace-pre">{l}</span>
        ))}
      </pre>
    </div>
  );
}

/** Read vmstat, top, iostat and perf output for a seeded machine and name the bottleneck. */
export function PerfLab() {
  const [idx, setIdx] = useState(0);
  const [variant, setVariant] = useState(0);
  const [picked, setPicked] = useState<PerfId | null>(null);
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
        if (Array.isArray(raw)) setDone(raw.filter((x): x is string => typeof x === "string"));
      } catch { /* storage unavailable */ }
    });
  }, []);
  const kind = PERF_ORDER[idx]!;
  const q = useMemo(() => makePerfQuestion(kind, idx + 1 + variant * 10), [kind, idx, variant]);
  const s = q.snapshot;
  const right = picked !== null && gradePerf(q, picked);

  const pick = (o: PerfId) => {
    if (picked) return;
    setPicked(o);
    sfx.click();
    if (gradePerf(q, o) && !done.includes(kind)) {
      const next = [...done, kind];
      setDone(next);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
      refreshAchievements();
      sfx.solve();
    }
  };
  const go = (i: number) => { setIdx(i); setVariant(0); setPicked(null); };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between gap-2">
        <Link href="/map" className="flex min-h-11 items-center font-pixel text-[10px] text-[#ffd0dd] pixel-shadow">◀ MAP</Link>
        <h1 className="font-pixel text-sm text-[#ffe27a] pixel-shadow">PERF LAB</h1>
        <span className="w-12" />
      </header>
      <div className="grid grid-cols-5 gap-1" role="tablist" aria-label="Scenarios">
        {PERF_ORDER.map((k, i) => (
          <button key={k} role="tab" aria-selected={i === idx} data-testid={`pf-${i}`} onClick={() => go(i)} className={`gb-box min-h-11 font-pixel text-[8px] ${i === idx ? "bg-[#ffe27a]!" : ""}`}>
            {i + 1}{done.includes(k) ? "★" : ""}
          </button>
        ))}
      </div>
      <section className="gb-box flex flex-col gap-2 p-3" aria-label="Tool output">
        <p className="font-pixel text-[8px] leading-4 text-[#5a5078]">{s.cores} CORES · {(s.memTotal / 1024).toFixed(0)} GIB RAM</p>
        <p className="text-[14px]" data-testid="pf-symptom"><Rich text={s.symptom} /></p>
        <Block title="VMSTAT 1 4" lines={formatVmstat(s)} testid="pf-vmstat" />
        <Block title="TOP (SUMMARY)" lines={formatTop(s)} testid="pf-top" />
        <Block title="TOP -H (THREADS)" lines={formatThreads(s)} testid="pf-threads" />
        <Block title="IOSTAT -X" lines={formatIostat(s)} testid="pf-iostat" />
        <Block title="PERF TOP" lines={formatPerf(s)} testid="pf-perf" />
        <p className="text-[11px] text-[#5a5078]">Abbreviated output; vmstat memory is in KiB and CPU columns are percentages. Real column sets vary a little by procps-ng and sysstat version (as of 2026).</p>
      </section>
      <section className="gb-box flex flex-col gap-2 p-3" aria-label="Diagnosis">
        <p className="font-pixel text-[9px] leading-4">WHAT IS THE BOTTLENECK?</p>
        <div className="flex flex-col gap-1.5">
          {q.options.map((o) => (
            <button key={o} data-testid={`pfo-${o}`} disabled={picked !== null} onClick={() => pick(o)} className={`gb-box min-h-11 px-2 text-left text-[13px] ${picked === o ? (right ? "bg-[#9fe0b0]!" : "bg-[#f0a0a0]!") : picked && o === q.answer ? "bg-[#9fe0b0]!" : ""}`}>
              <Rich text={PERF_DIAGS[o].label} />
            </button>
          ))}
        </div>
        {picked ? (
          <>
            <p className={`font-pixel text-[9px] leading-4 ${right ? "text-[#2f7a2a]" : "text-[#a02040]"}`} data-testid="pf-result">{right ? "CORRECT ★" : "NOT QUITE"}</p>
            <p className="text-[13px]" data-testid="pf-evidence">Evidence: {q.evidence}.</p>
            <p className="text-[13px]" data-testid="pf-why"><Rich text={PERF_DIAGS[q.answer].why} /></p>
            <div className="grid grid-cols-2 gap-2">
              <button data-testid="pf-again" onClick={() => { setVariant(variant + 1); setPicked(null); }} className="gb-box min-h-11 font-pixel text-[9px]">NEW VARIANT</button>
              <button data-testid="pf-next" onClick={() => go((idx + 1) % PERF_ORDER.length)} className="gb-box min-h-11 font-pixel text-[9px]">NEXT SCENARIO</button>
            </div>
          </>
        ) : null}
      </section>
    </main>
  );
}
