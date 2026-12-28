"use client";
/**
 * All sound is synthesized with the Web Audio API — no audio files, no
 * licensing. The context is created on the first user gesture (browser
 * policy); effects and music each respect their own saved toggle.
 *
 * iPhone (as of December 2026): where `navigator.audioSession` exists (Safari
 * 16.4+) the session is marked "ambient", so the ring/silent switch silences
 * the game and other apps' audio keeps playing.
 */
import type { MoveType } from "@/game/engine/types";
import { getAudio, onAudioChange } from "./settings";
import { midiHz, stepNotes, stepSeconds, TRACKS, type Note, type TrackId } from "./tracks";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
/** the tune a screen asked for; it sounds only while music is on */
let wanted: TrackId | null = null;
let playing: { id: TrackId; out: GainNode; timer: ReturnType<typeof setInterval> } | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  // "suspended" before a gesture; iOS also reports "interrupted" after a call
  if (ctx.state !== "running" && ctx.state !== "closed") void ctx.resume();
  return ctx;
}

/** The context for a sound effect: none when effects are off. */
const fx = () => (getAudio().sfx ? ac() : null);

function tone(freq: number, dur: number, o: { type?: OscillatorType; gain?: number; slide?: number; delay?: number; at?: number; dest?: AudioNode } = {}) {
  const c = o.dest ? ctx : fx();
  if (!c || !master) return;
  const t0 = o.at ?? c.currentTime + (o.delay ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * o.slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(o.gain ?? 0.2, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(o.dest ?? master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur: number, o: { gain?: number; freq?: number; q?: number; delay?: number; sweep?: number; at?: number; dest?: AudioNode } = {}) {
  const c = o.dest ? ctx : fx();
  if (!c || !master || !noiseBuf) return;
  const t0 = o.at ?? c.currentTime + (o.delay ?? 0);
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.setValueAtTime(o.freq ?? 1200, t0);
  if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, t0 + dur);
  f.Q.value = o.q ?? 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(o.gain ?? 0.3, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(o.dest ?? master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() {
    tone(880, 0.06, { type: "square", gain: 0.05 });
  },
  /** Message-box text tick. */
  blip() {
    tone(1200, 0.02, { type: "square", gain: 0.018 });
  },
  levelUp() {
    [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.18, { type: "square", gain: 0.06, delay: i * 0.08 }));
  },
  charge() {
    tone(180, 0.6, { type: "sawtooth", gain: 0.05, slide: 4 });
    noise(0.6, { gain: 0.05, freq: 400, sweep: 3000 });
  },
  cast(kind: MoveType) {
    const base: Record<MoveType, number> = { process: 880, scheduler: 660, sync: 520, memory: 330, storage: 147, io: 990 };
    const f = base[kind];
    tone(f, 0.35, { type: "sawtooth", gain: 0.09, slide: 0.5 });
    tone(f * 1.5, 0.3, { type: "square", gain: 0.04, slide: 0.6, delay: 0.03 });
    noise(0.25, { gain: 0.12, freq: 2500, sweep: 500 });
  },
  hit(crit = false) {
    tone(crit ? 70 : 90, 0.35, { type: "sine", gain: 0.5, slide: 0.4 });
    noise(0.22, { gain: crit ? 0.5 : 0.32, freq: 900, sweep: 150 });
    if (crit) tone(1760, 0.3, { type: "triangle", gain: 0.08, slide: 0.5, delay: 0.02 });
  },
  hurt() {
    tone(160, 0.3, { type: "square", gain: 0.12, slide: 0.35 });
    noise(0.2, { gain: 0.25, freq: 600, sweep: 120 });
  },
  miss() {
    tone(330, 0.25, { type: "triangle", gain: 0.1, slide: 0.5 });
    tone(247, 0.3, { type: "triangle", gain: 0.08, slide: 0.5, delay: 0.1 });
  },
  error() {
    tone(200, 0.12, { type: "square", gain: 0.08 });
    tone(150, 0.2, { type: "square", gain: 0.08, delay: 0.12 });
  },
  victory() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, { type: "triangle", gain: 0.12, delay: i * 0.12 }));
    tone(1047, 1.2, { type: "sine", gain: 0.08, delay: 0.5 });
  },
  defeat() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, { type: "sawtooth", gain: 0.06, delay: i * 0.2 }));
  },
  /** A new Kerneldex entry. */
  unlockDex() {
    tone(1318, 0.15, { type: "sine", gain: 0.08 });
    tone(1760, 0.3, { type: "sine", gain: 0.08, delay: 0.1 });
  },
  /** A creature sinking off the field. */
  faint() {
    tone(440, 0.6, { type: "square", gain: 0.07, slide: 0.2 });
    noise(0.4, { gain: 0.12, freq: 500, sweep: 80, delay: 0.15 });
  },
  /** A gym badge is awarded. */
  badge() {
    [523, 523, 523, 698, 880].forEach((f, i) => tone(f, i === 4 ? 0.6 : 0.14, { type: "square", gain: 0.07, delay: i * 0.11 }));
    tone(1760, 0.7, { type: "triangle", gain: 0.05, delay: 0.5 });
  },
  /** A lab challenge is cleared. */
  solve() {
    [784, 1047, 1319].forEach((f, i) => tone(f, 0.22, { type: "triangle", gain: 0.1, delay: i * 0.07 }));
  },
};

/** How far ahead (seconds) music notes are handed to the audio clock, and how often. */
const LOOKAHEAD = 0.2;
const TICK_MS = 50;

function playNote(n: Note, at: number, step: number, dest: AudioNode) {
  if (n.voice === "lead") tone(midiHz(n.midi), step * n.steps * 0.92, { type: n.wave, gain: n.wave === "square" || n.wave === "sawtooth" ? 0.07 : 0.16, at, dest });
  else if (n.voice === "bass") tone(midiHz(n.midi), step * n.steps * 0.9, { type: n.wave, gain: 0.2, at, dest });
  else if (n.voice === "kick") tone(110, 0.12, { type: "sine", gain: 0.3, slide: 0.4, at, dest });
  else if (n.voice === "snare") noise(0.1, { gain: 0.14, freq: 1800, at, dest });
  else noise(0.035, { gain: 0.06, freq: 8000, at, dest });
}

function halt() {
  if (!playing) return;
  clearInterval(playing.timer);
  // cuts the notes already queued on the audio clock too
  playing.out.disconnect();
  playing = null;
}

/** Make what is sounding match what was asked for and what the player allows. */
function sync() {
  const id = getAudio().music ? wanted : null;
  if (playing?.id === id) return;
  halt();
  if (!id) return;
  const c = ac();
  if (!c || !master) return;
  const track = TRACKS[id];
  const step = stepSeconds(track);
  const out = c.createGain();
  out.gain.value = 0.35;
  out.connect(master);
  let at = 0;
  let n = 0;
  const pump = () => {
    // a suspended context's clock stands still: wait rather than pile notes up
    if (c.state !== "running") return;
    // first note, or the timer was throttled: carry on from now
    if (at < c.currentTime) at = c.currentTime + 0.05;
    while (at < c.currentTime + LOOKAHEAD) {
      for (const note of stepNotes(track, n)) playNote(note, at, step, out);
      at += step;
      n++;
    }
  };
  playing = { id, out, timer: setInterval(pump, TICK_MS) };
  pump();
}

export const music = {
  play(id: TrackId) {
    wanted = id;
    sync();
  },
  /** Silence, e.g. for a victory jingle. Stops `id` only, when given. */
  stop(id?: TrackId) {
    if (id && wanted !== id) return;
    wanted = null;
    sync();
  },
  /** the tune currently sounding */
  playing: () => playing?.id ?? null,
};

/**
 * Browser wiring, mounted once: wake the context on a gesture (deep links load
 * without one), go quiet while the page is hidden, and follow the toggles.
 */
export function installAudio(): () => void {
  const wake = () => {
    const a = getAudio();
    if (a.music || a.sfx) ac();
  };
  const visible = () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else wake();
  };
  const gestures = ["pointerdown", "keydown", "touchend"] as const;
  gestures.forEach((e) => window.addEventListener(e, wake, { capture: true }));
  document.addEventListener("visibilitychange", visible);
  const off = onAudioChange(sync);
  return () => {
    gestures.forEach((e) => window.removeEventListener(e, wake, { capture: true }));
    document.removeEventListener("visibilitychange", visible);
    off();
  };
}
