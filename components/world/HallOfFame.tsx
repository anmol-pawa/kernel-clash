"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { PixelSprite } from "@/components/ui/PixelSprite";
import { GYMS } from "@/content/gyms";
import { ALL_FOES, CREDITS, ENDING_LINES } from "@/content/league";
import { starterById } from "@/content/starters";
import { hasWonLeague, type HallEntry } from "@/game/engine/league";
import { ELITE_ART, partnerArt } from "@/game/sprites";
import { BADGES } from "@/game/sprites/overworld";
import { useSave } from "@/lib/save";

const noSub = () => () => {};

/** The winning partner as it was on the day. */
function winner(e: HallEntry) {
  const starter = starterById(e.partner)!;
  const art = partnerArt(starter, e.evolved);
  return { art, name: art.name };
}

/** The ending: what the Champion says, who won, everything beaten, and the credits. */
export function HallOfFame() {
  const save = useSave();
  const hydrated = useSyncExternalStore(noSub, () => true, () => false);
  if (!hydrated) return <main className="h-dvh bg-[#100e24]" />;
  const won = hasWonLeague(save.league);
  const latest = save.hall.at(-1);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]" data-testid="hall">
      <header className="flex items-center justify-between gap-2">
        <Link href="/league" className="flex min-h-11 items-center font-pixel text-[10px] text-[#ffd0dd] pixel-shadow">◀ BACK</Link>
        <h1 className="font-pixel text-sm text-[#ffe27a] pixel-shadow">HALL OF FAME</h1>
        <span className="w-12" />
      </header>
      {!won ? (
        <p className="gb-box p-4 text-center text-[15px]" data-testid="hall-locked">
          The hall is empty. Beat the Champion to write your name on the wall.
        </p>
      ) : (
        <>
          <section className="gb-box flex flex-col gap-1.5 p-3 text-[15px] leading-snug" aria-label="Ending">
            {ENDING_LINES.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </section>
          {latest && (
            <section className="flex flex-col items-center gap-2 border-4 border-[#ffe27a] bg-[#1c1a4a] p-3 text-white" aria-label="Champion partner" data-testid="hall-winner">
              <PixelSprite sprite={winner(latest).art.front} scale={3} className="h-auto w-40 sm:w-48" />
              <p className="font-pixel text-[11px] text-[#ffe27a]">
                {winner(latest).name.toUpperCase()} · Lv{latest.level}
              </p>
            </section>
          )}
          <section className="grid grid-cols-5 gap-1 bg-[#1c1a4a] p-2" aria-label="Foes beaten">
            {ALL_FOES.map((f) => (
              <PixelSprite key={f.id} sprite={ELITE_ART[f.id].front} scale={1} still className="h-auto w-full" />
            ))}
          </section>
          <section className="gb-box flex flex-wrap items-center justify-center gap-1 p-2" aria-label="Badges">
            {GYMS.map((g, i) => (
              <span key={g.id} title={g.badge} className={save.badges.includes(g.id) ? "" : "opacity-30 brightness-0"}>
                <PixelSprite sprite={BADGES[i]} scale={2} />
              </span>
            ))}
          </section>
          {save.hall.length > 0 && (
            <section className="gb-box flex flex-col gap-1 p-3" aria-label="Victories">
              <h2 className="font-pixel text-[10px]">VICTORIES</h2>
              <ol className="text-[14px]">
                {save.hall.map((e, i) => (
                  <li key={i}>
                    {e.day} · {winner(e).name} · Lv{e.level}
                  </li>
                ))}
              </ol>
            </section>
          )}
          <section className="gb-box flex flex-col gap-2 p-3" aria-label="Credits" data-testid="credits">
            <h2 className="font-pixel text-[10px]">CREDITS</h2>
            <dl className="flex flex-col gap-2">
              {CREDITS.map((c) => (
                <div key={c.role}>
                  <dt className="font-pixel text-[8px] text-[#5a5078]">{c.role.toUpperCase()}</dt>
                  <dd className="text-[14px] leading-snug">{c.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}
    </main>
  );
}
