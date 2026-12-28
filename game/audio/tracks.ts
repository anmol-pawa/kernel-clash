/**
 * The game's original music, as data: one short looping tune per gym, plus the
 * map, a quick battle, the League and the Champion. Pure (no audio here), so
 * tests can check every note; `synth.ts` turns the notes into oscillators.
 *
 * A tune is four bars of eight eighth-notes. The lead line is written in scale
 * degrees above the root (7 = the root an octave up, in a seven-note scale),
 * with "." for a rest and "-" to hold the note before it.
 */

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  dominant: [0, 1, 4, 5, 7, 8, 10],
} as const;

export const STEPS_PER_BAR = 8;
export const BARS = 4;
export const LOOP_STEPS = STEPS_PER_BAR * BARS;

export type Wave = "square" | "triangle" | "sawtooth" | "sine";
export type BassStyle = "long" | "pulse" | "walk" | "octave";

export interface Track {
  bpm: number;
  /** MIDI note of the lead's degree 0 */
  root: number;
  scale: keyof typeof SCALES;
  wave: Wave;
  /** the scale degree each bar's bass sits on */
  chords: readonly [number, number, number, number];
  bass: BassStyle;
  /** one bar, repeated: k = kick, s = snare, h = hat, . = nothing */
  drums: string;
  /** one string per bar, eight tokens each */
  lead: readonly [string, string, string, string];
}

export const TRACKS = {
  overworld: { bpm: 100, root: 67, scale: "major", wave: "triangle", chords: [0, 3, 4, 0], bass: "long", drums: "k...h...",
    lead: ["0 - 2 4 - . 2 .", "5 - 4 3 - - . .", "4 - 6 8 - 6 4 .", "2 - 1 0 - - - ."] },
  battle: { bpm: 132, root: 64, scale: "minor", wave: "square", chords: [0, 5, 6, 4], bass: "pulse", drums: "k.h.s.h.",
    lead: ["0 2 4 . 4 3 2 .", "5 . 5 4 2 - . .", "6 4 6 . 8 6 4 .", "4 - 2 - 1 - 4 ."] },
  basics: { bpm: 112, root: 60, scale: "major", wave: "square", chords: [0, 4, 5, 3], bass: "pulse", drums: "k.h.s.h.",
    lead: ["0 . 0 2 4 . 2 .", "4 . 4 6 8 - . .", "5 . 7 5 4 . 2 .", "3 . 2 . 1 - 4 ."] },
  processes: { bpm: 116, root: 62, scale: "mixolydian", wave: "square", chords: [0, 6, 3, 0], bass: "walk", drums: "k.hhs.h.",
    lead: ["0 2 . 0 4 . 2 6", "6 - 4 . 6 - 8 .", "3 5 . 3 7 . 5 9", "7 - 4 2 0 - . ."] },
  scheduling: { bpm: 120, root: 65, scale: "dorian", wave: "triangle", chords: [0, 3, 0, 4], bass: "octave", drums: "khhhshhh",
    lead: ["0 . 4 . 0 . 4 .", "3 . 7 . 5 . 3 .", "0 . 4 . 7 . 4 .", "8 . 6 . 4 . 1 ."] },
  sync: { bpm: 96, root: 57, scale: "minor", wave: "triangle", chords: [0, 3, 5, 4], bass: "long", drums: "k..hs..h",
    lead: ["7 - - 6 4 - . .", "5 - - 3 1 - . .", "2 - 4 - 7 - 9 -", "8 - - 6 4 - - ."] },
  deadlocks: { bpm: 108, root: 59, scale: "phrygian", wave: "sawtooth", chords: [0, 1, 0, 1], bass: "pulse", drums: "k.k.s.h.",
    lead: ["0 1 0 . 3 - 1 .", "1 2 1 . 4 - 2 .", "0 1 0 . 5 - 3 .", "1 - 3 - 1 - 0 ."] },
  memory: { bpm: 92, root: 58, scale: "major", wave: "triangle", chords: [0, 5, 3, 4], bass: "walk", drums: "k...s...",
    lead: ["4 - - 2 0 - 2 .", "5 - - 4 2 - . .", "3 - 5 - 7 - 5 -", "4 - - - 1 - - ."] },
  virtual: { bpm: 88, root: 63, scale: "lydian", wave: "sine", chords: [0, 1, 0, 4], bass: "long", drums: "k.....h.",
    lead: ["0 - 3 - 4 - - .", "8 - 5 - 3 - - .", "7 - 6 - 3 - 2 .", "4 - - 1 0 - - ."] },
  storage: { bpm: 128, root: 55, scale: "minor", wave: "square", chords: [0, 6, 5, 6], bass: "octave", drums: "k.hks.hh",
    lead: ["0 2 4 7 4 2 0 .", "6 8 10 . 8 6 . .", "5 7 9 12 9 7 5 .", "6 . 8 . 10 - - ."] },
  interview: { bpm: 138, root: 61, scale: "harmonic", wave: "sawtooth", chords: [0, 3, 4, 4], bass: "pulse", drums: "k.shk.sh",
    lead: ["7 . 6 7 4 . . .", "8 . 7 8 5 . 3 .", "4 6 8 6 4 6 8 10", "11 - 8 - 6 - 4 ."] },
  linux: { bpm: 124, root: 66, scale: "dorian", wave: "square", chords: [0, 6, 3, 4], bass: "octave", drums: "k.h.shh.",
    lead: ["0 4 7 4 9 7 4 .", "6 . 8 . 10 8 6 .", "3 5 7 10 7 5 3 .", "4 - 6 8 - 6 4 ."] },
  lockfree: { bpm: 144, root: 64, scale: "minor", wave: "square", chords: [0, 0, 3, 4], bass: "walk", drums: "khskhksh",
    lead: ["7 . 7 . 6 4 . 2", "0 2 4 . 6 . 7 .", "10 . 10 . 9 7 . 5", "8 . 6 4 8 . 11 ."] },
  isolation: { bpm: 104, root: 56, scale: "dominant", wave: "sawtooth", chords: [0, 1, 3, 1], bass: "long", drums: "k..ks...",
    lead: ["0 - 1 2 - 1 0 .", "1 - 3 5 - 3 1 .", "3 - 5 7 - 8 7 .", "5 - 3 1 - - 0 ."] },
  league: { bpm: 140, root: 62, scale: "harmonic", wave: "square", chords: [0, 5, 3, 4], bass: "octave", drums: "k.hsk.hs",
    lead: ["0 - 4 - 7 - 6 4", "5 - 7 - 9 - 7 5", "3 4 5 . 7 8 7 .", "6 - 8 - 11 - - ."] },
  champion: { bpm: 152, root: 60, scale: "harmonic", wave: "sawtooth", chords: [0, 3, 5, 4], bass: "walk", drums: "kkshkksh",
    lead: ["7 4 7 9 7 4 2 .", "10 7 10 12 10 7 5 .", "12 . 9 . 7 . 9 12", "11 - 13 - 14 - - ."] },
} as const satisfies Record<string, Track>;

export type TrackId = keyof typeof TRACKS;

export const isTrackId = (id: string): id is TrackId => Object.hasOwn(TRACKS, id);

/** MIDI note of a scale degree above the track's root (degrees run past the octave and below zero). */
export function degreeToMidi(t: Track, degree: number): number {
  const s = SCALES[t.scale];
  const oct = Math.floor(degree / s.length);
  return t.root + 12 * oct + s[degree - oct * s.length]!;
}

export const midiHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export type Note =
  | { voice: "lead" | "bass"; midi: number; /** length in steps */ steps: number; wave: Wave }
  | { voice: "kick" | "snare" | "hat" };

const DRUMS: Record<string, "kick" | "snare" | "hat"> = { k: "kick", s: "snare", h: "hat" };

const leadTokens = (t: Track) => t.lead.flatMap((bar) => bar.split(" "));

function bassNote(t: Track, step: number): Note | null {
  const chord = t.chords[Math.floor(step / STEPS_PER_BAR) % BARS]!;
  const i = step % STEPS_PER_BAR;
  const at = (degree: number, steps: number): Note => ({ voice: "bass", midi: degreeToMidi(t, degree) - 24, steps, wave: "triangle" });
  if (t.bass === "long") return i === 0 ? at(chord, 7) : null;
  if (t.bass === "pulse") return i % 2 === 0 ? at(chord, 1) : null;
  if (t.bass === "octave") return at(chord + (i % 2) * SCALES[t.scale].length, 1);
  return i % 2 === 0 ? at(chord + [0, 2, 4, 2][i / 2]!, 2) : null;
}

/** Everything that starts on one step of the loop (`step` may run past the loop's end). */
export function stepNotes(t: Track, step: number): Note[] {
  const at = step % LOOP_STEPS;
  const out: Note[] = [];
  const lead = leadTokens(t);
  const token = lead[at]!;
  if (token !== "." && token !== "-") {
    let steps = 1;
    while (at + steps < LOOP_STEPS && lead[at + steps] === "-") steps++;
    out.push({ voice: "lead", midi: degreeToMidi(t, Number(token)), steps, wave: t.wave });
  }
  const bass = bassNote(t, at);
  if (bass) out.push(bass);
  const drum = DRUMS[t.drums[at % STEPS_PER_BAR]!];
  if (drum) out.push({ voice: drum });
  return out;
}

/** Seconds one step (an eighth note) lasts. */
export const stepSeconds = (t: Track) => 30 / t.bpm;
