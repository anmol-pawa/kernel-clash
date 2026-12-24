"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { PixelSprite } from "@/components/ui/PixelSprite";
import { ALL_FOES, FIGHTABLE, type PhaseKind } from "@/content/league";
import { sfx } from "@/game/audio/synth";
import { foeState, hasWonLeague, leagueProgress, leagueUnlocked, MAX_FAILS } from "@/game/engine/league";
import { ELITE_ART } from "@/game/sprites";
import { useSave } from "@/lib/save";
import { GYMS } from "@/content/gyms";

const noSub = () => () => {};
const PHASE: Record<PhaseKind, string> = { cards: "CARDS", lab: "LAB", code: "CODE" };

/** The League hub: five foes with their phases, locked until every badge is earned. */
export function League() {
  const save = useSave();
  const hydrated = useSyncExternalStore(noSub, () => true, () => false);
  if (!hydrated) return <main className="h-dvh bg-[#100e24]" />;
  const open = leagueUnlocked(save.badges);
  const { done, total } = leagueProgress(save.league);
  const missing = GYMS.length - GYMS.filter((g) => save.badges.includes(g.id)).length;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]" data-testid="league">
      <header className="flex items-center justify-between gap-2">
        <Link href="/map" className="flex min-h-11 items-center font-pixel text-[10px] text-[#ffd0dd] pixel-shadow">◀ BACK</Link>
        <h1 className="font-pixel text-sm text-[#ffe27a] pixel-shadow">THE LEAGUE</h1>
        <span className="w-12" />
      </header>
      <section className="gb-box flex flex-col gap-1 p-3" aria-label="Status">
        <span className="font-pixel text-[10px]">{done}/{total} BEATEN</span>
        <p className="text-[14px] leading-snug">
          {open ? `Four elites in any order, then the Champion. Each fight runs cards, then a lab, then a code round; ${MAX_FAILS} failed attempts end the run.` : `Earn every gym badge to enter. ${missing} still to win.`}
        </p>
      </section>
      {hasWonLeague(save.league) && (
        <Link href="/league/hall" onClick={() => sfx.click()} data-testid="hall-link" className="gb-box flex min-h-12 items-center justify-center bg-[#ffe27a] font-pixel text-[11px]">
          ★ HALL OF FAME
        </Link>
      )}
      <ul className="flex flex-col gap-2">
        {ALL_FOES.map((f) => {
          const st = foeState(f.id, save.league, save.badges);
          const art = ELITE_ART[f.id];
          const fight = FIGHTABLE.includes(f.id);
          return (
            <li key={f.id} className="gb-box flex items-center gap-3 p-3" data-testid={`foe-${f.id}`} data-state={st}>
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-[#1c1a4a]" aria-hidden>
                {art ? <PixelSprite sprite={art.front} scale={1} still className={st === "locked" ? "brightness-0 opacity-60" : ""} /> : <span className="font-pixel text-lg text-white/40">?</span>}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-pixel text-[10px] leading-snug">{st === "locked" && !art ? "???" : f.name.toUpperCase()}</span>
                <span className="text-[13px] leading-snug text-[#5a5078]">{f.theme}</span>
                <span className="font-pixel text-[8px] text-[#5a5078]">
                  {f.phases.map((p) => PHASE[p.kind]).join(" › ")} · {st === "defeated" ? "BEATEN" : st === "open" ? (fight ? "OPEN" : "COMING SOON") : "LOCKED"}
                </span>
              </div>
              {fight && st !== "locked" && (
                <Link href={`/league/${f.id}`} onClick={() => sfx.click()} data-testid={`fight-${f.id}`} className="flex min-h-11 items-center rounded-[4px] border-2 border-[var(--box-edge)] bg-[#ffe27a] px-2 font-pixel text-[9px]">
                  {st === "defeated" ? "REMATCH" : "FIGHT"}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
