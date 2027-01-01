"use client";
import { Rich } from "@/components/ui/Rich";
import Link from "next/link";
import { PixelSprite } from "@/components/ui/PixelSprite";
import type { Gym } from "@/content/gyms";
import { sfx } from "@/game/audio/synth";
import { answerText } from "@/game/engine/question";
import { formatTime, type BestTime, type RunResult } from "@/game/engine/rematch";
import { BOSSES } from "@/game/sprites/index";
import { END_BUTTON } from "./Battle";

const OPTION = "gb-box flex min-h-16 flex-col items-start justify-center gap-1.5 px-3 py-2 text-left";

/** Shown when you return to a beaten gym: the usual rematch, or interview difficulty. */
export function RematchChoice({ gym, best, onPick }: { gym: Gym; best: BestTime | undefined; onPick: (mode: "normal" | "interview") => void }) {
  const pick = (mode: "normal" | "interview") => {
    sfx.click();
    onPick(mode);
  };
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-3 px-4 py-[max(1rem,env(safe-area-inset-top))] land:max-w-3xl land:flex-row land:items-center land:gap-5 land:py-2" data-testid="rematch-choice">
      <div className="flex flex-col items-center gap-2 land:w-2/5">
        <PixelSprite sprite={BOSSES[gym.id].front} scale={2} className="land:h-auto land:w-32" />
        <h1 className="text-center font-pixel text-[12px] leading-5 text-[#ffe27a] pixel-shadow">
          REMATCH: {gym.boss.name.toUpperCase()}
        </h1>
      </div>
      <div className="flex flex-col gap-3 land:flex-1">
        <button type="button" className={OPTION} onClick={() => pick("normal")} data-testid="rematch-normal">
          <span className="font-pixel text-[11px]">▶ NORMAL</span>
          <span className="text-[14px] leading-snug">No clock. Every answer is explained as you go.</span>
        </button>
        <button type="button" className={`${OPTION} bg-[#ffe27a]!`} onClick={() => pick("interview")} data-testid="rematch-interview">
          <span className="font-pixel text-[11px]">▶ INTERVIEW</span>
          <span className="text-[14px] leading-snug">A clock on every question, fresh variants, no hints. Explanations wait for the debrief.</span>
          <span className="font-pixel text-[9px]" data-testid="best-time">
            {best ? `BEST ${formatTime(best.ms)} · ${best.correct}/${best.total}` : "NO BEST TIME YET"}
          </span>
        </button>
        <Link href="/map" className="flex min-h-11 items-center justify-center font-pixel text-[10px] text-[#ffd0dd] pixel-shadow">
          ◀ MAP
        </Link>
      </div>
    </main>
  );
}

/** After an interview run: what you missed, the right answer and why. */
export function Debrief({ run, onClose }: { run: RunResult; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col gap-2 bg-[#100e24] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]" role="dialog" aria-modal="true" aria-labelledby="debrief-title" data-testid="debrief">
      <h2 id="debrief-title" className="text-center font-pixel text-[12px] leading-5 text-[#ffe27a]">
        DEBRIEF · {run.correct}/{run.total} · {formatTime(run.ms)}
      </h2>
      <ol className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-2 overflow-y-auto">
        {run.missed.map(({ q, timedOut }) => (
          <li key={q.id} className="gb-box flex flex-col gap-2 p-3 text-[14px] leading-snug !text-[var(--box-ink)]">
            <p className="font-pixel text-[9px] text-[#8a3a3a]">{timedOut ? "OUT OF TIME" : "MISSED"}</p>
            <p className="whitespace-pre-line font-bold"><Rich text={q.prompt} /></p>
            {"code" in q && q.code && <pre className="overflow-x-auto font-mono text-[11px] leading-[1.35]">{q.code}</pre>}
            {(q.kind === "bugspot" || q.kind === "fill") && <pre className="overflow-x-auto font-mono text-[11px] leading-[1.35]">{q.lines.join("\n")}</pre>}
            <p className="break-words">
              <span className="font-pixel text-[9px]">ANSWER </span>
              {q.kind === "bugspot" || q.kind === "fill" ? answerText(q) : <Rich text={answerText(q)} />}
            </p>
            <p><Rich text={q.explain} /></p>
          </li>
        ))}
      </ol>
      <div className="mx-auto flex w-full max-w-2xl">
        <button type="button" autoFocus onClick={onClose} className={END_BUTTON} data-testid="close-debrief">
          ▶ CLOSE
        </button>
      </div>
    </div>
  );
}
