import { PixelCanvas, type SpriteSheet } from "@/lib/pixel";
import type { Backdrop } from "./scenery";
import { lazy } from "@/lib/lazy";

/**
 * Fence Foundry Gym's battle scene: a violet dusk over a foundry yard. On the
 * horizon stand towers ruled into cache-line rows, with a huge two-leaf fence
 * gate between them (acquire on one side, release on the other). Props are
 * barrier posts with a glowing amber orb, stacked cache-line blocks and
 * slab tiles; the platform is a slab ruled in 64-byte cells.
 */
const FF_COLOURS = {
  o: "#12081f",
  f: "#241040",
  F: "#3a1c66",
  n: "#5c3292",
  N: "#8a5ac8",
  w: "#f1e6ff",
  d: "#1a0c30",
  D: "#2c1650",
  e: "#6a44a0",
  E: "#b690e8",
  y: "#f0b83c",
  Y: "#ffe28a",
  g: "#58d8a8",
  G: "#b4f5dc",
  s: "#0c0418",
};

const lcg = (seed: number) => {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

/** A tower ruled into rows (cache lines); `lit` rows glow amber like a line held by one core. */
function tower(k: PixelCanvas, x: number, base: number, w: number, h: number, lit: number[]) {
  const T = new PixelCanvas(k.w, k.h);
  T.rect(x, base - h, w, h, "F");
  T.rect(x, base - h, w, 2, "n");
  T.rect(x + w - 3, base - h, 3, h, "f");
  for (let r = 1; r * 6 < h; r++) T.rect(x, base - h + r * 6, w, 1, "D");
  for (const r of lit) T.rect(x + 2, base - h + r * 6 + 2, w - 6, 2, "y");
  T.outline("o");
  k.stamp(T.toGrid(), 0, 0);
}

function fenceHorizon(): string[] {
  const W = 160;
  const H = 80;
  const k = new PixelCanvas(W, H);
  const rnd = lcg(311);
  tower(k, 6, H - 8, 16, 40, [2, 4]);
  tower(k, 26, H - 8, 12, 28, [1]);
  tower(k, 120, H - 8, 14, 34, [3]);
  tower(k, 138, H - 8, 16, 46, [1, 5]);
  // the gate: two scythe-shaped leaves swinging apart around an amber orb
  const G = new PixelCanvas(W, H);
  G.rect(56, 22, 5, 50, "e");
  G.rect(56, 22, 2, 50, "E");
  G.rect(99, 22, 5, 50, "e");
  G.rect(99, 22, 2, 50, "E");
  G.line(61, 26, 78, 52, "N");
  G.line(61, 27, 78, 53, "n");
  G.line(99, 26, 82, 52, "N");
  G.line(99, 27, 82, 53, "n");
  G.rect(54, 20, 9, 3, "E");
  G.rect(97, 20, 9, 3, "E");
  G.ellipse(80, 46, 5, 5, ["y", "Y", "w"], [-0.4, -0.8]);
  G.outline("o");
  k.stamp(G.toGrid(), 0, 0);
  // low slag hills and foot
  const r = new PixelCanvas(W, H);
  for (let x = 0; x < W; x++) {
    const y = H - 10 - Math.round(7 * (0.5 + 0.5 * Math.sin(x / 8) * Math.cos(x / 19)));
    for (let yy = y; yy < H - 8; yy++) r.px(x, yy, yy - y < 2 ? "n" : "F");
  }
  r.outline("o");
  k.stamp(r.toGrid(), 0, 0);
  k.rect(0, H - 8, W, 8, "f");
  k.rect(0, H - 8, W, 1, "o");
  for (let i = 0; i < 12; i++) k.rect(Math.floor(rnd() * (W - 6)), H - 6 + Math.floor(rnd() * 4), 3 + Math.floor(rnd() * 3), 1, "F");
  return k.toGrid();
}
export const FENCE_HORIZON: SpriteSheet = lazy({ name: "Fence foundry yard", palette: FF_COLOURS }, { idle: () => [fenceHorizon()] });

/** A barrier post: an iron bar with a crossbar and a glowing orb on top. */
function barrierPost(): string[] {
  const k = new PixelCanvas(24, 36);
  k.rect(10, 12, 4, 22, "e");
  k.rect(10, 12, 1, 22, "E");
  k.rect(13, 12, 1, 22, "D");
  k.rect(4, 18, 16, 3, "n");
  k.rect(4, 18, 16, 1, "E");
  k.rect(6, 31, 12, 4, "D");
  k.rect(6, 31, 12, 1, "e");
  k.ellipse(12, 9, 4, 4, ["y", "Y", "w"], [-0.4, -0.8]);
  k.outline("o");
  return k.toGrid();
}
export const BARRIER_POST: SpriteSheet = lazy({ name: "Barrier post", palette: FF_COLOURS }, { idle: () => [barrierPost()] });

/** Stacked cache-line blocks, the top one lit. */
function lineStack(): string[] {
  const k = new PixelCanvas(22, 18);
  for (let i = 0; i < 3; i++) {
    const y = 12 - i * 6;
    k.rect(2, y, 18, 6, i === 2 ? "N" : "e");
    k.rect(2, y, 18, 1, "E");
    for (let x = 6; x < 20; x += 4) k.rect(x, y + 1, 1, 5, "D");
  }
  k.rect(3, 1, 4, 1, "y");
  k.outline("o");
  return k.toGrid();
}
export const LINE_STACK: SpriteSheet = lazy({ name: "Cache-line stack", palette: FF_COLOURS }, { idle: () => [lineStack()] });

/** A flat slab tile with a green status lamp. */
function slabTile(): string[] {
  const k = new PixelCanvas(30, 8);
  k.ellipse(15, 4, 14, 3, ["d", "D", "e"], [0, -1]);
  k.line(8, 4, 22, 4, "d");
  k.px(15, 3, "g");
  k.px(16, 3, "G");
  k.outline("o");
  return k.toGrid();
}
export const SLAB_TILE: SpriteSheet = lazy({ name: "Slab tile", palette: FF_COLOURS }, { idle: () => [slabTile()] });

/** A battle platform: a slab ruled in 64-byte cells with an amber CAS rune. */
function slabPlatform(): string[] {
  const k = new PixelCanvas(74, 20);
  k.ellipse(37, 13, 35, 6, ["s", "d", "D"], [-0.2, -1]);
  k.ellipse(37, 9, 33, 7, ["e", "N", "E", "w"], [-0.3, -1]);
  k.ellipse(37, 9, 24, 5, ["n", "e"], [0, -1]);
  for (let x = 17; x <= 57; x += 8) k.line(x, 5, x, 13, "d");
  k.rect(46, 7, 6, 3, "y");
  k.rect(46, 7, 6, 1, "Y");
  k.outline("o");
  return k.toGrid();
}
export const SLAB_PLATFORM: SpriteSheet = lazy({ name: "Fence platform", palette: FF_COLOURS }, { idle: () => [slabPlatform()] });

export const FENCE_FOUNDRY: Backdrop = {
  name: "Fence Foundry",
  sky: [0x0c0420, 0x16083a, 0x24104e, 0x3a1c6a, 0x5a2e86, 0x8c4a9a, 0xe0906a],
  specks: { count: 36, color: 0xf1e6ff, kind: "stars" },
  horizon: FENCE_HORIZON,
  ground: { base: 0x3a2c5a, stripe: 0x45356a, edge: 0x1c1232 },
  platform: SLAB_PLATFORM,
  props: [
    { sheet: BARRIER_POST, x: 100, y: 262, scale: 3 },
    { sheet: BARRIER_POST, x: 950, y: 440, scale: 3, flip: true },
    { sheet: BARRIER_POST, x: 40, y: 420, scale: 3 },
    { sheet: BARRIER_POST, x: 520, y: 292, scale: 2, flip: true },
    { sheet: LINE_STACK, x: 340, y: 310, scale: 2 },
    { sheet: LINE_STACK, x: 1080, y: 530, scale: 3, flip: true },
    { sheet: LINE_STACK, x: 880, y: 330, scale: 2 },
    ...([
      [220, 300], [420, 360], [620, 420], [680, 350], [800, 390], [440, 540], [700, 520], [860, 500], [1000, 400], [-40, 330],
    ] as const).map(([x, y], i) => ({ sheet: SLAB_TILE, x, y, scale: y < 340 ? 2 : 3, flip: i % 2 === 1 })),
  ],
};
