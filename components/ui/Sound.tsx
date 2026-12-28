"use client";
import { useEffect, useState } from "react";
import { setAudio, useAudio, type AudioSettings } from "@/game/audio/settings";
import { installAudio, music, sfx } from "@/game/audio/synth";
import type { TrackId } from "@/game/audio/tracks";

/** Mounted once in the root layout. */
export function AudioRoot() {
  useEffect(() => installAudio(), []);
  return null;
}

/** Loop `id` while the calling screen is mounted (null = no music). */
export function useMusic(id: TrackId | null) {
  useEffect(() => {
    if (!id) return;
    music.play(id);
    return () => music.stop(id);
  }, [id]);
}

/** A screen with no logic of its own can ask for music with this. */
export function Music({ track }: { track: TrackId }) {
  useMusic(track);
  return null;
}

const ROWS: { key: keyof AudioSettings; label: string }[] = [
  { key: "music", label: "MUSIC" },
  { key: "sfx", label: "EFFECTS" },
];

/** The speaker button and its two switches. `className` positions it; `up` opens the panel above. */
export function SoundMenu({ className = "relative", up = false }: { className?: string; up?: boolean }) {
  const audio = useAudio();
  const [open, setOpen] = useState(false);
  const silent = !audio.music && !audio.sfx;
  return (
    <div className={`z-30 ${className}`} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Sound settings" className="gb-box flex h-11 w-11 items-center justify-center" data-testid="sound-button">
        {/* a pixel speaker, crossed out when everything is off */}
        <svg viewBox="0 0 12 10" width="24" height="20" shapeRendering="crispEdges" aria-hidden="true" fill="currentColor">
          <path d="M0 3h2V2h1V1h1V0h1v10H4V9H3V8H2V7H0z" />
          {silent ? (
            <path fill="#c03030" d="M7 3h1v1h1v1h1V4h1V3h1v1h-1v1h-1v1h1v1h1v1h-1V7h-1V6H9v1H8v1H7V7h1V6h1V5H8V4H7z" />
          ) : (
            <path d="M6 3h1v1h1v2H7v1H6V6h1V4H6zM8 1h1v1h1v1h1v4h-1v1H9v1H8V8h1V7h1V3H9V2H8z" />
          )}
        </svg>
      </button>
      {open && (
        <div className={`gb-box absolute right-0 flex w-44 flex-col gap-1.5 p-2 text-left ${up ? "bottom-12" : "top-12"}`} data-testid="sound-panel">
          {ROWS.map((r) => (
            <button
              key={r.key}
              type="button"
              role="switch"
              aria-checked={audio[r.key]}
              onClick={() => {
                setAudio({ [r.key]: !audio[r.key] });
                sfx.click();
              }}
              className={`flex min-h-11 items-center justify-between rounded-[4px] border-2 border-[var(--box-edge)] px-2 font-pixel text-[9px] ${audio[r.key] ? "bg-[#ffe27a]" : "bg-white"}`}
              data-testid={`sound-${r.key}`}
            >
              <span>{r.label}</span>
              <span>{audio[r.key] ? "ON" : "OFF"}</span>
            </button>
          ))}
          <p className="font-sans text-[12px] leading-tight">On iPhone, the ring/silent switch also mutes the game.</p>
        </div>
      )}
    </div>
  );
}
