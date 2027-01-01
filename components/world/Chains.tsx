"use client";
import { Rich } from "@/components/ui/Rich";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { AnswerPanel, type Reveal } from "@/components/battle/AnswerPanel";
import { END_BUTTON } from "@/components/battle/Battle";
import { INTERVIEW_CHAINS } from "@/content/interviewChains";
import { sfx } from "@/game/audio/synth";
import { chainResult, chainVerdict, nextQuestion, type Chain, type ChainStep } from "@/game/engine/chains";
import { grade, type McqQ, type Response } from "@/game/engine/question";
import { recordAnswer, saveChain, useSave } from "@/lib/save";

const noSub = () => () => {};

function Run({ chain, onExit }: { chain: Chain; onExit: () => void }) {
  const [steps, setSteps] = useState<ChainStep[]>([]);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [isBest, setIsBest] = useState(false);
  const q: McqQ | null = nextQuestion(chain, steps);
  const index = steps.length;
  const link = chain.links[Math.min(index, chain.links.length - 1)];
  const soft = q !== null && q !== link.q;

  const submit = (r: Response) => {
    if (!q || reveal) return;
    const correct = grade(q, r);
    setReveal({ response: r, correct });
    recordAnswer(q.id, correct);
    if (correct) sfx.hit();
    else sfx.error();
  };
  const next = () => {
    if (!q || !reveal) return;
    sfx.click();
    const all = [...steps, { soft, correct: reveal.correct }];
    setSteps(all);
    setReveal(null);
    if (all.length === chain.links.length) setIsBest(saveChain(chain.id, chainResult(chain, all).points));
  };

  if (!q) {
    const r = chainResult(chain, steps);
    return (
      <div className="flex flex-col gap-3" data-testid="chain-card">
        <div className="gb-box flex flex-col items-center gap-1 p-4 text-center">
          <p className="font-pixel text-[9px] text-[#5a5078]">{chain.title.toUpperCase()} · RESULT</p>
          <p className="font-pixel text-lg" style={{ textShadow: "2px 2px 0 #1a1430" }} data-testid="chain-points">
            {r.points}/{r.max} PTS
          </p>
          <p className="text-[15px] leading-snug">{chainVerdict(r)}</p>
          {isBest && <p className="font-pixel text-[9px] text-[#b8283e]">NEW BEST!</p>}
        </div>
        <button type="button" onClick={onExit} className={`${END_BUTTON} flex-none bg-[#ffe27a]! py-3`} data-testid="chain-back">
          ◀ ALL CHAINS
        </button>
      </div>
    );
  }

  return (
    <>
      <p className="font-pixel text-[9px]">
        {chain.title.toUpperCase()} · FOLLOW-UP {index + 1}/{chain.links.length}
        {soft ? " · GENTLER" : ""}
      </p>
      {index === 0 && <p className="text-[14px] italic text-[#ffd0dd]">“<Rich text={chain.opener} />”</p>}
      <p className="msg-box p-3 text-[16px] leading-snug" data-testid="chain-prompt">
        <Rich text={q.prompt} />
      </p>
      <AnswerPanel key={q.id} q={q} disabled={reveal !== null} reveal={reveal} onSubmit={submit} />
      {reveal && (
        <div className="msg-box flex flex-col gap-2 p-3 text-[15px] leading-snug" data-testid="chain-feedback" data-correct={reveal.correct}>
          <p className="font-pixel text-[10px]" style={{ color: reveal.correct ? "#2f7a2a" : "#b8283e" }}>
            {reveal.correct ? "CORRECT" : "NOT QUITE"}
          </p>
          {!reveal.correct && <p data-testid="chain-hint">Hint: <Rich text={link.hint} /></p>}
          <p><Rich text={q.explain} /></p>
          {!reveal.correct && index + 1 < chain.links.length && <p className="text-[#5a5078]">Next: a gentler follow-up.</p>}
        </div>
      )}
      {reveal && (
        <button type="button" onClick={next} className={`${END_BUTTON} flex-none bg-[#ffe27a]! py-3`} data-testid="chain-next">
          {index + 1 === chain.links.length ? "SEE RESULT ▶" : "NEXT FOLLOW-UP ▶"}
        </button>
      )}
    </>
  );
}

export function Chains() {
  const save = useSave();
  const hydrated = useSyncExternalStore(noSub, () => true, () => false);
  const [active, setActive] = useState<Chain | null>(null);
  if (!hydrated) return <main className="h-dvh bg-[#100e24]" />;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between gap-2">
        <Link href="/interview" className="flex min-h-11 items-center font-pixel text-[10px] text-[#ffd0dd] pixel-shadow">
          ◀ BACK
        </Link>
        <h1 className="font-pixel text-sm text-[#ffe27a] pixel-shadow">FOLLOW-UPS</h1>
        <span className="w-12" />
      </header>
      {active ? (
        <Run key={active.id} chain={active} onExit={() => setActive(null)} />
      ) : (
        <>
          <p className="msg-box p-3 text-[15px] leading-snug">A real interviewer keeps digging. Each chain starts easy and goes deeper. Miss one and you get a hint, then a gentler follow-up. No timer.</p>
          <ul className="flex flex-col gap-2" aria-label="Chains">
            {INTERVIEW_CHAINS.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => { sfx.click(); setActive(c); }} className="gb-box flex min-h-11 w-full flex-col gap-1 p-3 text-left active:translate-y-px" data-testid={`chain-${c.id}`}>
                  <span className="flex justify-between font-pixel text-[10px]">
                    <span>▶ {c.title.toUpperCase()}</span>
                    <span className="text-[#5a5078]">{save.chains[c.id] !== undefined ? `BEST ${save.chains[c.id]}/${c.links.length * 2}` : `${c.links.length} Q`}</span>
                  </span>
                  <span className="text-[14px] leading-snug">“<Rich text={c.opener} />”</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
