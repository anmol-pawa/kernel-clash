import { PixelCanvas, type SpriteSheet } from "@/lib/pixel";
import type { Backdrop } from "./scenery";
import { lazy } from "@/lib/lazy";

/**
 * Ringwind Gym's battle scene: a windy teal coast at dusk. Far off, two huge
 * stone rings hang one above the other, like io_uring's submission and
 * completion queues, with amber request packets caught in their slots. Props
 * are slotted ring pylons, glass-green boulders and ripples in the sand.
 */
const RW_COLOURS = {
  o: "#06222a",
  f: "#0e3a46",
  F: "#17566a",
  n: "#2a7a90",
  N: "#58b4c8",
  w: "#e6fbff",
  d: "#12303a",
  D: "#1f4c5a",
  e: "#3a7e90",
  E: "#8ed0e0",
  y: "#f0b83c",
  Y: "#ffe28a",
  m: "#d84a9e",
  M: "#ff8ccb",
  s: "#0a1c24",
};

const lcg = (seed: number) => {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

/** A tilted ring (annulus) with slot dividers; `packets` marks which slots carry an amber request. */
function ring(k: PixelCanvas, cx: number, cy: number, rx: number, ry: number, thick: number, slots: number, packets: number[], ramp: string[]) {
  const R = new PixelCanvas(k.w, k.h);
  R.ellipse(cx, cy, rx, ry, ramp, [-0.4, -0.8]);
  // hollow centre: paint it back to nothing by stamping the sky colour ".", drawn as transparent
  for (let y = 0; y < R.h; y++)
    for (let x = 0; x < R.w; x++) {
      const u = (x + 0.5 - cx) / (rx - thick);
      const v = (y + 0.5 - cy) / (ry - thick * 0.6);
      if (u * u + v * v < 1) R.px(x, y, ".");
    }
  for (let i = 0; i < slots; i++) {
    const a = (i / slots) * Math.PI * 2;
    const x0 = Math.round(cx + Math.cos(a) * (rx - thick));
    const y0 = Math.round(cy + Math.sin(a) * (ry - thick * 0.6));
    const x1 = Math.round(cx + Math.cos(a) * rx);
    const y1 = Math.round(cy + Math.sin(a) * ry);
    R.line(x0, y0, x1, y1, "d");
    if (packets.includes(i)) {
      const mx = Math.round((x0 + x1) / 2);
      const my = Math.round((y0 + y1) / 2);
      R.rect(mx - 1, my - 1, 3, 2, "y");
      R.px(mx - 1, my - 1, "Y");
    }
  }
  R.outline("o");
  k.stamp(R.toGrid(), 0, 0);
}

function ringHorizon(): string[] {
  const W = 160;
  const H = 80;
  const k = new PixelCanvas(W, H);
  const rnd = lcg(77);
  // two far rings, upper one smaller and further off
  ring(k, 108, 20, 26, 14, 6, 10, [1, 4, 7], ["n", "N", "E"]);
  ring(k, 108, 46, 32, 16, 7, 12, [0, 3, 5, 9], ["F", "n", "N"]);
  // low headlands with a dark foot
  const hills = (base: number, amp: number, body: string, light: string) => {
    const r = new PixelCanvas(W, H);
    for (let x = 0; x < W; x++) {
      const y = base - Math.round(amp * (0.5 + 0.5 * Math.sin(x / 9 + base) * Math.cos(x / 23)));
      for (let yy = y; yy < base; yy++) r.px(x, yy, yy - y < 2 ? light : body);
    }
    r.outline("o");
    k.stamp(r.toGrid(), 0, 0);
  };
  hills(H - 16, 16, "F", "n");
  hills(H - 7, 10, "f", "F");
  k.rect(0, H - 7, W, 7, "f");
  k.rect(0, H - 7, W, 1, "o");
  for (let i = 0; i < 14; i++) k.rect(Math.floor(rnd() * (W - 6)), H - 5 + Math.floor(rnd() * 4), 3 + Math.floor(rnd() * 3), 1, "F");
  return k.toGrid();
}

export const RING_HORIZON: SpriteSheet = lazy({ name: "Ringwind coast", palette: RW_COLOURS }, { idle: () => [ringHorizon()] });

/** A standing ring pylon: a slotted stone post with a glowing amber packet in one slot. */
function ringPylon(): string[] {
  const k = new PixelCanvas(24, 36);
  k.rect(8, 8, 8, 26, "e");
  k.rect(8, 8, 2, 26, "E");
  k.rect(14, 8, 2, 26, "D");
  for (const y of [14, 22, 30]) k.rect(8, y, 8, 1, "d");
  k.rect(10, 17, 4, 3, "y");
  k.rect(10, 17, 4, 1, "Y");
  k.rect(5, 32, 14, 4, "D");
  k.rect(5, 32, 14, 1, "e");
  k.ellipse(12, 8, 6, 3, ["e", "E", "w"], [-0.3, -1]);
  k.outline("o");
  return k.toGrid();
}
export const RING_PYLON: SpriteSheet = lazy({ name: "Ring pylon", palette: RW_COLOURS }, { idle: () => [ringPylon()] });

/** A glass-green boulder with a light edge. */
function glassRock(): string[] {
  const k = new PixelCanvas(20, 14);
  k.ellipse(10, 8, 9, 5, ["f", "F", "n", "N"], [-0.5, -0.8]);
  k.rect(5, 4, 5, 1, "w");
  k.line(9, 6, 13, 10, "f");
  k.outline("o");
  return k.toGrid();
}
export const GLASS_ROCK: SpriteSheet = lazy({ name: "Glass rock", palette: RW_COLOURS }, { idle: () => [glassRock()] });

/** Wind ripples in the sand. */
function windRipple(): string[] {
  const k = new PixelCanvas(30, 8);
  k.ellipse(15, 4, 14, 3, ["d", "D"], [0, -1]);
  k.ellipse(15, 4, 8, 1.5, ["D", "d"], [0, -1]);
  k.px(15, 4, "M");
  k.outline("o");
  return k.toGrid();
}
export const WIND_RIPPLE: SpriteSheet = lazy({ name: "Wind ripple", palette: RW_COLOURS }, { idle: () => [windRipple()] });

/** A battle platform: a flat ring disc with slots and a magenta fin-crest stone. */
function ringPlatform(): string[] {
  const k = new PixelCanvas(74, 20);
  k.ellipse(37, 13, 35, 6, ["s", "d", "D"], [-0.2, -1]);
  k.ellipse(37, 9, 33, 7, ["e", "N", "E", "w"], [-0.3, -1]);
  k.ellipse(37, 9, 24, 5, ["n", "e"], [0, -1]);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    k.line(Math.round(37 + Math.cos(a) * 24), Math.round(9 + Math.sin(a) * 5), Math.round(37 + Math.cos(a) * 32), Math.round(9 + Math.sin(a) * 6), "d");
  }
  k.rect(46, 7, 6, 3, "y");
  k.rect(46, 7, 6, 1, "Y");
  k.outline("o");
  return k.toGrid();
}
export const RING_PLATFORM: SpriteSheet = lazy({ name: "Ring platform", palette: RW_COLOURS }, { idle: () => [ringPlatform()] });

export const RINGWIND: Backdrop = {
  name: "Ringwind Coast",
  sky: [0x061c26, 0x0a2c3a, 0x0f4252, 0x185e70, 0x2a8496, 0x6cbcc8, 0xf0c890],
  specks: { count: 40, color: 0xe6fbff, kind: "stars" },
  horizon: RING_HORIZON,
  ground: { base: 0x2a5a5c, stripe: 0x336a6c, edge: 0x143236 },
  platform: RING_PLATFORM,
  props: [
    { sheet: RING_PYLON, x: 100, y: 262, scale: 3 },
    { sheet: RING_PYLON, x: 950, y: 440, scale: 3, flip: true },
    { sheet: RING_PYLON, x: 40, y: 420, scale: 3 },
    { sheet: RING_PYLON, x: 520, y: 292, scale: 2, flip: true },
    { sheet: GLASS_ROCK, x: 340, y: 310, scale: 2 },
    { sheet: GLASS_ROCK, x: 1080, y: 530, scale: 3, flip: true },
    { sheet: GLASS_ROCK, x: 880, y: 330, scale: 2 },
    ...([
      [220, 300], [420, 360], [620, 420], [680, 350], [800, 390], [440, 540], [700, 520], [860, 500], [1000, 400], [-40, 330],
    ] as const).map(([x, y], i) => ({ sheet: WIND_RIPPLE, x, y, scale: y < 340 ? 2 : 3, flip: i % 2 === 1 })),
  ],
};
