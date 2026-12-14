"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { READINESS_TOPICS } from "@/content/readiness";
import { INTERVIEW_CHAINS } from "@/content/interviewChains";
import { sfx } from "@/game/audio/synth";
import { overallScore, topicReadiness, weakAreaPlan, type Level } from "@/game/engine/readiness";
import { useSave } from "@/lib/save";

const noSub = () => () => {};
const TINT: Record<Level, string> = { new: "#8a84a8", shaky: "#e8566b", building: "#ffd34e", ready: "#7ad66b" };
const WORD: Record<Level, string> = { new: "NEW", shaky: "SHAKY", building: "BUILDING", ready: "READY" };

export function Readiness() {
  const save = useSave();
  const hydrated = useSyncExternalStore(noSub, () => true, () => false);
  const [now] = useState(() => Date.now());
  if (!hydrated) return <main className="h-dvh bg-[#100e24]" />;
  const rs = READINESS_TOPICS.map((t) => topicReadiness(t, { deck: save.leitner, lessons: save.lessons, badges: save.badges, now }));
  const plan = weakAreaPlan(READINESS_TOPICS, rs);
  const overall = overallScore(rs);
  const best = save.interviewBest;
  const chainsDone = INTERVIEW_CHAINS.filter((c) => save.chains[c.id] !== undefined).length;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]" data-testid="readiness">
      <header className="flex items-center justify-between gap-2">
        <Link href="/map" className="flex min-h-11 items-center font-pixel text-[10px] text-[#ffd0dd] pixel-shadow">◀ BACK</Link>
        <h1 className="font-pixel text-sm text-[#ffe27a] pixel-shadow">READINESS</h1>
        <span className="w-12" />
      </header>
      <section className="gb-box flex flex-col gap-1 p-3" aria-label="Overall">
        <span className="font-pixel text-[10px]">OVERALL <span data-testid="overall">{overall}</span>/100</span>
        <p className="text-[14px] leading-snug">
          Mock loop: {best ? `best ${best.correct}/${best.total} right (${best.points}/${best.max} pts)` : "not taken yet"}. Follow-up chains: {chainsDone}/{INTERVIEW_CHAINS.length} tried.
        </p>
        <p className="text-[13px] leading-snug text-[#5a5078]">Score per topic = recall of cards you have seen (half), lessons passed (30%) and the badge (20%).</p>
      </section>
      <section className="flex flex-col gap-2" aria-label="Weak-area plan">
        <h2 className="font-pixel text-[10px] text-[#ffe27a] pixel-shadow">YOUR PLAN</h2>
        {plan.length === 0 ? (
          <p className="msg-box p-3 text-[15px]">Every topic is ready. Keep reviewing so the boxes stay full.</p>
        ) : (
          plan.map(({ topic, steps }, i) => (
            <div key={topic.id} className="gb-box flex flex-col gap-1.5 p-3" data-testid={`plan-${topic.id}`}>
              <span className="font-pixel text-[10px]">{i + 1}. {topic.name.toUpperCase()} <span className="text-[#5a5078]">{topic.score}</span></span>
              <ul className="flex flex-col gap-1">
                {steps.map((s) => (
                  <li key={s.kind}>
                    <Link href={s.href} onClick={() => sfx.click()} className="flex min-h-11 items-center rounded-[4px] border-2 border-[var(--box-edge)] bg-white px-2 text-[14px] leading-tight active:translate-y-px">▶ {s.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
      <section className="flex flex-col gap-2" aria-label="Topics">
        <h2 className="font-pixel text-[10px] text-[#ffe27a] pixel-shadow">TOPICS</h2>
        <ul className="flex flex-col gap-2">
          {rs.map((r) => (
            <li key={r.id} className="gb-box flex flex-col gap-1 p-2" data-testid={`topic-${r.id}`}>
              <span className="flex justify-between gap-2 font-pixel text-[9px]">
                <span>{r.name.toUpperCase()}</span>
                <span style={{ color: TINT[r.level] }} className="shrink-0 [text-shadow:0_1px_0_#1a1430]">{WORD[r.level]} {r.score}</span>
              </span>
              <span className="h-2.5 w-full overflow-hidden rounded-[2px] border-2 border-[#1a1430] bg-[#d8d2ee]" role="progressbar" aria-valuenow={r.score} aria-valuemin={0} aria-valuemax={100} aria-label={`${r.name} readiness`}>
                <span className="block h-full" style={{ width: `${r.score}%`, background: TINT[r.level] }} />
              </span>
              <span className="text-[12px] text-[#5a5078]">{r.seen} cards seen · {r.shaky} shaky · {r.due} due · lessons {r.lessonsDone}/{r.lessonsTotal}{r.badge ? " · badge" : ""}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
