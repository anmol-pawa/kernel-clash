import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GYMS } from "@/content/gyms";
import { DEFAULT_AUDIO, parseAudio } from "@/game/audio/settings";
import { BARS, degreeToMidi, isTrackId, LOOP_STEPS, stepNotes, STEPS_PER_BAR, TRACKS, type Track } from "@/game/audio/tracks";

const all = Object.entries(TRACKS) as [string, Track][];

describe("music tracks", () => {
  it("has a tune for every gym and each special screen", () => {
    for (const g of GYMS) expect(isTrackId(g.id), g.id).toBe(true);
    for (const id of ["overworld", "battle", "league", "champion"]) expect(isTrackId(id)).toBe(true);
    expect(all).toHaveLength(GYMS.length + 4);
  });

  it("every tune is its own melody", () => {
    expect(new Set(all.map(([, t]) => t.lead.join("|"))).size).toBe(all.length);
  });

  it.each(all)("%s is a well-formed four-bar loop", (_, t) => {
    expect(t.lead).toHaveLength(BARS);
    for (const bar of t.lead) {
      const tokens = bar.split(" ");
      expect(tokens).toHaveLength(STEPS_PER_BAR);
      for (const tok of tokens) expect(tok).toMatch(/^(\.|-|\d+)$/);
    }
    expect(t.drums).toMatch(/^[ksh.]{8}$/);
    const notes = Array.from({ length: LOOP_STEPS }, (_, i) => stepNotes(t, i)).flat();
    for (const n of notes) {
      if (n.voice !== "lead" && n.voice !== "bass") continue;
      expect(Number.isInteger(n.midi)).toBe(true);
      // inside a phone speaker's useful range
      expect(n.midi).toBeGreaterThanOrEqual(28);
      expect(n.midi).toBeLessThanOrEqual(96);
      expect(n.steps).toBeGreaterThanOrEqual(1);
    }
    expect(notes.some((n) => n.voice === "bass")).toBe(true);
    expect(stepNotes(t, LOOP_STEPS + 3)).toEqual(stepNotes(t, 3));
  });

  it("degrees wrap by the octave, and a held note lasts its holds", () => {
    const t = TRACKS.basics; // C major from middle C (MIDI 60)
    expect([0, 2, 4, 7, 9, -1].map((d) => degreeToMidi(t, d))).toEqual([60, 64, 67, 72, 76, 59]);
    // overworld bar 1 is "0 - 2 4 - . 2 ."
    expect(stepNotes(TRACKS.overworld, 0).find((n) => n.voice === "lead")).toMatchObject({ midi: 67, steps: 2 });
  });
});

describe("sound settings", () => {
  it("defaults to on and survives junk", () => {
    for (const raw of [null, "", "nonsense", "null", "{}", "[]"]) expect(parseAudio(raw)).toEqual(DEFAULT_AUDIO);
    expect(parseAudio('{"music":false}')).toEqual({ music: false, sfx: true });
    expect(parseAudio('{"music":false,"sfx":false}')).toEqual({ music: false, sfx: false });
  });
});

describe("synth and the toggles", () => {
  let started = 0;
  let contexts = 0;
  const node = () => ({
    connect: <T>(to: T) => to,
    disconnect: vi.fn(),
    start: () => void started++,
    stop: vi.fn(),
    gain: param(),
    frequency: param(),
    Q: { value: 0 },
    type: "",
    buffer: null,
  });
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  class FakeContext {
    state = "running";
    currentTime = 0;
    sampleRate = 100;
    destination = {};
    constructor() {
      contexts++;
    }
    createGain = node;
    createOscillator = node;
    createBufferSource = node;
    createBiquadFilter = node;
    createBuffer = () => ({ getChannelData: () => new Float32Array(100) });
  }
  let store: Record<string, string>;
  const session = { type: "auto" };

  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    started = contexts = 0;
    store = {};
    vi.stubGlobal("window", { AudioContext: FakeContext });
    vi.stubGlobal("navigator", { audioSession: session });
    vi.stubGlobal("localStorage", { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v) });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("makes no sound, and no audio context, when both are off", async () => {
    store["kernel-clash-audio-v1"] = '{"music":false,"sfx":false}';
    const { sfx, music } = await import("@/game/audio/synth");
    sfx.victory();
    sfx.hit(true);
    music.play("sync");
    expect([contexts, started, music.playing()]).toEqual([0, 0, null]);
  });

  it("mutes effects and music independently and remembers it", async () => {
    const { sfx, music } = await import("@/game/audio/synth");
    const { setAudio } = await import("@/game/audio/settings");
    setAudio({ sfx: false });
    sfx.click();
    expect(started).toBe(0);
    music.play("basics");
    expect(music.playing()).toBe("basics");
    expect(started).toBeGreaterThan(0);
    expect(session.type).toBe("ambient");
    setAudio({ music: false });
    expect(JSON.parse(store["kernel-clash-audio-v1"]!)).toEqual({ music: false, sfx: false });
  });

  it("switches tunes, and only the screen that asked for a tune can stop it by name", async () => {
    const { music } = await import("@/game/audio/synth");
    music.play("overworld");
    music.play("league");
    music.stop("overworld");
    expect(music.playing()).toBe("league");
    music.stop();
    expect(music.playing()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
