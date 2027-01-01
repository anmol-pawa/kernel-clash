"use client";
import { Rich } from "@/components/ui/Rich";
import { LABS_DONE } from "@/lib/labs";
import { refreshAchievements } from "@/lib/save";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { sfx } from "@/game/audio/synth";
import { DIAGS, diagnose, formatCall, gradeStrace, makeQuestion, type DiagId } from "@/game/sim/straceLab";

/** The ten traces, in a fixed order that does not follow the answer list. */
export const STRACE_ORDER: readonly DiagId[] = ["refused", "enoent", "lockwait", "fsync", "emfile", "idle", "tinyreads", "enomem", "spin", "eacces"];

const KEY = LABS_DONE.strace.key;

/** Read a seeded `strace -T` trace and say what is wrong with the process. */
export function StraceLab() {
  const [idx, setIdx] = useState(0);
  const [variant, setVariant] = useState(0);
  const [picked, setPicked] = useState<DiagId | null>(null);
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    // read after hydration so server and client markup agree
    queueMicrotask(() => {
      try {
        const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
        if (Array.isArray(raw)) setDone(raw.filter((x): x is string => typeof x === "string"));
      } catch { /* storage unavailable */ }
    });
  }, []);
  const kind = STRACE_ORDER[idx]!;
  const q = useMemo(() => makeQuestion(kind, idx + 1 + variant * 10), [kind, idx, variant]);
  const lines = q.trace.calls.map(formatCall);
  const evidence = diagnose(q.trace.calls)?.line ?? -1;
  const right = picked !== null && gradeStrace(q, picked);

  const pick = (o: DiagId) => {
    if (picked) return;
    setPicked(o);
    sfx.click();
    if (gradeStrace(q, o) && !done.includes(kind)) {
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
        <h1 className="font-pixel text-sm text-[#ffe27a] pixel-shadow">STRACE LAB</h1>
        <span className="w-12" />
      </header>
      <div className="grid grid-cols-5 gap-1" role="tablist" aria-label="Traces">
        {STRACE_ORDER.map((k, i) => (
          <button key={k} role="tab" aria-selected={i === idx} data-testid={`st-${i}`} onClick={() => go(i)} className={`gb-box min-h-11 font-pixel text-[8px] ${i === idx ? "bg-[#ffe27a]!" : ""}`}>
            {i + 1}{done.includes(k) ? "★" : ""}
          </button>
        ))}
      </div>
      <section className="gb-box flex flex-col gap-2 p-3" aria-label="Trace">
        <p className="font-pixel text-[8px] leading-4 text-[#5a5078]">{q.trace.command.toUpperCase()}</p>
        <p className="text-[14px]" data-testid="st-symptom"><Rich text={q.trace.symptom} /></p>
        <pre className="max-h-[22rem] overflow-auto border-2 border-[#1a1430] bg-[#1a1430] p-2 font-mono text-[11px] leading-4 text-[#d8f0c8]" data-testid="st-trace" tabIndex={0}>
          {lines.map((l, i) => (
            <span key={i} className={`block whitespace-pre ${picked && i === evidence ? "bg-[#a02040] text-white" : ""}`} data-line={i}>{l}</span>
          ))}
        </pre>
        <p className="text-[11px] text-[#5a5078]">Abbreviated strace -T output; [xN] means that call was repeated N times in a row and collapsed.</p>
      </section>
      <section className="gb-box flex flex-col gap-2 p-3" aria-label="Diagnosis">
        <p className="font-pixel text-[9px] leading-4">WHAT IS GOING ON?</p>
        <div className="flex flex-col gap-1.5">
          {q.options.map((o) => (
            <button key={o} data-testid={`sto-${o}`} disabled={picked !== null} onClick={() => pick(o)} className={`gb-box min-h-11 px-2 text-left text-[13px] ${picked === o ? (right ? "bg-[#9fe0b0]!" : "bg-[#f0a0a0]!") : picked && o === q.answer ? "bg-[#9fe0b0]!" : ""}`}>
              <Rich text={DIAGS[o].label} />
            </button>
          ))}
        </div>
        {picked ? (
          <>
            <p className={`font-pixel text-[9px] leading-4 ${right ? "text-[#2f7a2a]" : "text-[#a02040]"}`} data-testid="st-result">{right ? "CORRECT ★" : "NOT QUITE"}</p>
            <p className="text-[13px]" data-testid="st-why"><Rich text={DIAGS[q.answer].why} /></p>
            <div className="grid grid-cols-2 gap-2">
              <button data-testid="st-again" onClick={() => { setVariant(variant + 1); setPicked(null); }} className="gb-box min-h-11 font-pixel text-[9px]">NEW VARIANT</button>
              <button data-testid="st-next" onClick={() => go((idx + 1) % STRACE_ORDER.length)} className="gb-box min-h-11 font-pixel text-[9px]">NEXT TRACE</button>
            </div>
          </>
        ) : null}
      </section>
    </main>
  );
}
