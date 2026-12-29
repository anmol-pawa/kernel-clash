"use client";
import { useEffect, useState } from "react";
import { Gauge } from "@/components/ui/kit";
import { PixelSprite } from "@/components/ui/PixelSprite";
import { GYMS } from "@/content/gyms";
import { isEvolved, partnerForm, starterById, starterLevel } from "@/content/starters";
import { ACHIEVEMENTS } from "@/game/engine/achievements";
import { dayKey, liveStreak } from "@/game/engine/daily";
import { formatTime } from "@/game/engine/rematch";
import { partnerArt } from "@/game/sprites/index";
import { BADGES } from "@/game/sprites/overworld";
import { labsSolved } from "@/lib/labs";
import { refreshAchievements, xpOf, type SaveData } from "@/lib/save";
import { trainerFacts } from "@/lib/trainer";
import { SaveBackup } from "./SaveBackup";

/** A pixel medal: gold on a red ribbon once earned, stone grey until then. */
function Medal({ on }: { on: boolean }) {
  const [rim, face, shine, ribbon] = on ? ["#b8641a", "#ffd34e", "#fff2b0", "#e8566b"] : ["#6e6a8e", "#b9b4d0", "#d8d2ee", "#8a84a8"];
  return (
    <svg viewBox="0 0 12 14" width={30} height={35} shapeRendering="crispEdges" className="shrink-0" aria-hidden>
      <path d="M2 0h3v1h1v4H4V3H3V2H2zM7 0h3v2H9v1H8v2H6V1h1z" fill={ribbon} />
      <path d="M4 4h4v1h2v2h1v4h-1v2H8v1H4v-1H2v-2H1V7h1V5h2z" fill="#1a1430" />
      <path d="M4 5h4v1h1v1h1v4H9v1H8v1H4v-1H3v-1H2V7h1V6h1z" fill={rim} />
      <path d="M4 6h4v1h1v4H8v1H4v-1H3V7h1z" fill={face} />
      <path d="M4 7h1V6h2v1H5v2H4z" fill={shine} />
    </svg>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b-2 border-dotted border-[#b9b4d0] py-1">
      <dt className="text-[13px] text-[#5a5078]">{label}</dt>
      <dd className="text-right font-pixel text-[9px] tabular-nums">{value}</dd>
    </div>
  );
}

/** The player's card: partner, badge case, records, best rematch times and achievements. */
export function TrainerCard({ save }: { save: SaveData }) {
  // read on every render: loading a backup rewrites the lab solves
  const labs = labsSolved();
  const [today] = useState(() => dayKey(new Date()));
  // a save from before achievements gets its earlier progress recorded on first view
  useEffect(() => refreshAchievements(), []);

  const f = trainerFacts(save, labs);
  const st = starterById(save.starter);
  const evolved = isEvolved(st, save.evolved);
  const times = GYMS.filter((g) => save.bestTimes[g.id]);
  const got = ACHIEVEMENTS.filter((a) => save.achievements[a.id]).length;
  const best = save.interviewBest;

  return (
    <div className="flex flex-col gap-3 land:grid land:grid-cols-2 land:items-start lg:grid lg:grid-cols-2 lg:items-start" data-testid="trainer-card">
      <div className="flex flex-col gap-3">
        <section className="gb-box flex flex-col gap-2 p-3" aria-label="Trainer">
          <div className="flex items-center gap-3">
            {save.starter ? <PixelSprite sprite={partnerArt(st, evolved).front} scale={2} className="h-24 w-24 shrink-0" /> : null}
            <div className="min-w-0 flex-1 font-pixel text-[10px] leading-5">
              <h2 className="text-[11px]">TRAINER CARD</h2>
              <p className="truncate" data-testid="card-partner">
                {save.starter ? `${partnerForm(st, evolved).name.toUpperCase()} Lv${starterLevel(xpOf(save, st.id))}` : "NO PARTNER YET"}
              </p>
              <p className="text-[#5a5078]">
                BADGES {f.badges}/{f.gymTotal}
              </p>
            </div>
          </div>
          <ul className="grid grid-cols-6 justify-items-center gap-1" aria-label="Badge case">
            {GYMS.map((g, i) => {
              const on = save.badges.includes(g.id);
              return (
                <li key={g.id} aria-label={`${g.badge}${on ? "" : " (not earned)"}`} className={on ? "" : "opacity-30 grayscale"}>
                  <PixelSprite sprite={BADGES[i]} scale={2} className="h-auto w-8" />
                </li>
              );
            })}
          </ul>
          <dl className="flex flex-col">
            <Stat label="Kerneldex recorded" value={`${f.caught}/${f.catchable}`} />
            <Stat label="Lesson checks" value={`${f.lessons}/${f.lessonTotal}`} />
            <Stat label="Lab challenges" value={`${f.labs}/${f.labTotal}`} />
            <Stat label="League" value={`${f.elites}/${f.eliteTotal}${f.champion ? " + CHAMPION" : ""}`} />
            <Stat label="Mock interview best" value={best ? `${best.points}/${best.max}` : "—"} />
            <Stat label="Daily streak (now / best)" value={`${liveStreak(save.daily, today)} / ${save.daily.best}`} />
          </dl>
        </section>
        <section className="gb-box flex flex-col gap-1 p-3" aria-label="Best rematch times">
          <h2 className="font-pixel text-[10px]">BEST TIMES</h2>
          {times.length === 0 ? (
            <p className="text-[14px] leading-snug text-[#5a5078]">Win an interview rematch in a beaten gym to set one.</p>
          ) : (
            <dl className="flex flex-col" data-testid="best-times">
              {times.map((g) => {
                const t = save.bestTimes[g.id];
                return <Stat key={g.id} label={g.name} value={`${formatTime(t.ms)} · ${t.correct}/${t.total}`} />;
              })}
            </dl>
          )}
        </section>
        <SaveBackup save={save} />
      </div>

      <section className="flex flex-col gap-2" aria-label="Achievements">
        <h2 className="font-pixel text-[10px] text-[#ffe27a] pixel-shadow" data-testid="ach-count">
          ACHIEVEMENTS {got}/{ACHIEVEMENTS.length}
        </h2>
        <ul className="flex flex-col gap-2">
          {ACHIEVEMENTS.map((a) => {
            const day = save.achievements[a.id];
            const [have, need] = a.progress(f);
            const shown = Math.min(have, need);
            return (
              <li key={a.id} className={`gb-box flex items-center gap-2.5 p-2 ${day ? "" : "!bg-[#e4e0f0]"}`} data-testid={`ach-${a.id}`} data-earned={!!day}>
                <Medal on={!!day} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-pixel text-[9px] leading-4">{a.name.toUpperCase()}</span>
                  <span className="text-[13px] leading-tight text-[#4a4468]">{a.goal}</span>
                  {day ? (
                    <span className="font-pixel text-[7px] text-[#2f7a3a]">EARNED {day}</span>
                  ) : need > 1 ? (
                    <Gauge label={`${shown}/${need}`} pct={shown / need} color="#40a8f8" thin labelColor="#9ad8ff" aria={{ name: `${a.name} progress`, now: shown, max: need }} />
                  ) : (
                    <span className="font-pixel text-[7px] text-[#6e6a8e]">LOCKED</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
