import { PixelCanvas, type SpriteSheet } from "@/lib/pixel";
import type { Backdrop } from "./scenery";
import { lazy } from "@/lib/lazy";

/**
 * Sandbox Citadel Gym's battle scene: a teal dusk over a walled sandbox yard.
 * On the horizon stand crenellated watchtowers around a great barred gate with
 * a glowing keyhole (the seccomp filter). Props are bollards with a key lamp,
 * stacked sealed crates and flagstones; the platform is a flagstone disc with a
 * gold key rune.
 */
const SC_COLOURS = {
  o: "#06201e",
  f: "#0a2a2c",
  F: "#0e3a3a",
  n: "#1f7068",
  N: "#3ab0a0",
  w: "#e6fff8",
  d: "#082220",
  D: "#134a48",
  e: "#2a8a80",
  E: "#9ff0dc",
  y: "#f0b83c",
  Y: "#ffe28a",
  r: "#a02a1e",
  R: "#ff5a4a",
  s: "#041412",
};

const lcg = (seed: number) => {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

/** A crenellated watchtower with a lit slit window. */
function watchtower(k: PixelCanvas, x: number, base: number, w: number, h: number, slit: number) {
  const T = new PixelCanvas(k.w, k.h);
  T.rect(x, base - h, w, h, "F");
  T.rect(x, base - h, w, 2, "n");
  T.rect(x + w - 3, base - h, 3, h, "f");
  for (let cx = x; cx < x + w; cx += 4) T.rect(cx, base - h - 3, 2, 3, "F");
  for (let r = 1; r * 7 < h; r++) T.rect(x, base - h + r * 7, w, 1, "D");
  T.rect(x + Math.floor(w / 2) - 1, base - h + slit, 2, 5, "y");
  T.outline("o");
  k.stamp(T.toGrid(), 0, 0);
}

function citadelHorizon(): string[] {
  const W = 160;
  const H = 80;
  const k = new PixelCanvas(W, H);
  const rnd = lcg(733);
  watchtower(k, 6, H - 8, 16, 42, 8);
  watchtower(k, 26, H - 8, 12, 30, 6);
  watchtower(k, 122, H - 8, 14, 34, 7);
  watchtower(k, 140, H - 8, 16, 46, 10);
  // the gate: a barred arch over a glowing keyhole
  const G = new PixelCanvas(W, H);
  G.rect(54, 24, 52, 48, "D");
  G.rect(54, 24, 52, 3, "e");
  G.ellipse(80, 26, 26, 10, ["F", "D", "n"], [0, -1]);
  for (let x = 58; x <= 102; x += 6) G.rect(x, 28, 2, 44, "N");
  G.rect(54, 44, 52, 2, "E");
  G.rect(54, 58, 52, 2, "E");
  G.ellipse(80, 50, 5, 5, ["r", "R", "w"], [-0.4, -0.8]);
  G.rect(79, 52, 3, 9, "r");
  G.outline("o");
  k.stamp(G.toGrid(), 0, 0);
  // low dunes and foot
  const r = new PixelCanvas(W, H);
  for (let x = 0; x < W; x++) {
    const y = H - 10 - Math.round(6 * (0.5 + 0.5 * Math.sin(x / 9) * Math.cos(x / 17)));
    for (let yy = y; yy < H - 8; yy++) r.px(x, yy, yy - y < 2 ? "n" : "F");
  }
  r.outline("o");
  k.stamp(r.toGrid(), 0, 0);
  k.rect(0, H - 8, W, 8, "f");
  k.rect(0, H - 8, W, 1, "o");
  for (let i = 0; i < 12; i++) k.rect(Math.floor(rnd() * (W - 6)), H - 6 + Math.floor(rnd() * 4), 3 + Math.floor(rnd() * 3), 1, "F");
  return k.toGrid();
}
export const CITADEL_HORIZON: SpriteSheet = lazy({ name: "Sandbox citadel yard", palette: SC_COLOURS }, { idle: () => [citadelHorizon()] });

/** A bollard: a stone post with a ring and a glowing key lamp on top. */
function keyBollard(): string[] {
  const k = new PixelCanvas(24, 36);
  k.rect(9, 14, 6, 20, "e");
  k.rect(9, 14, 2, 20, "E");
  k.rect(14, 14, 1, 20, "D");
  k.rect(6, 22, 12, 3, "n");
  k.rect(6, 22, 12, 1, "E");
  k.rect(6, 31, 12, 4, "D");
  k.rect(6, 31, 12, 1, "e");
  k.ellipse(12, 10, 4, 4, ["y", "Y", "w"], [-0.4, -0.8]);
  k.outline("o");
  return k.toGrid();
}
export const KEY_BOLLARD: SpriteSheet = lazy({ name: "Key bollard", palette: SC_COLOURS }, { idle: () => [keyBollard()] });

/** Stacked sealed crates, the top one stamped with a red seal. */
function sealedCrates(): string[] {
  const k = new PixelCanvas(22, 18);
  for (let i = 0; i < 3; i++) {
    const y = 12 - i * 6;
    k.rect(2, y, 18, 6, i === 2 ? "N" : "e");
    k.rect(2, y, 18, 1, "E");
    k.rect(2, y + 5, 18, 1, "D");
    k.rect(10, y + 1, 2, 4, "D");
  }
  k.rect(9, 1, 4, 3, "r");
  k.px(10, 2, "R");
  k.outline("o");
  return k.toGrid();
}
export const SEALED_CRATES: SpriteSheet = lazy({ name: "Sealed crates", palette: SC_COLOURS }, { idle: () => [sealedCrates()] });

/** A flat flagstone with a small key-slot mark. */
function flagstone(): string[] {
  const k = new PixelCanvas(30, 8);
  k.ellipse(15, 4, 14, 3, ["d", "D", "e"], [0, -1]);
  k.line(8, 4, 22, 4, "d");
  k.px(15, 3, "y");
  k.px(16, 3, "Y");
  k.outline("o");
  return k.toGrid();
}
export const FLAGSTONE: SpriteSheet = lazy({ name: "Flagstone", palette: SC_COLOURS }, { idle: () => [flagstone()] });

/** A battle platform: a flagstone disc with a gold key rune. */
function flagPlatform(): string[] {
  const k = new PixelCanvas(74, 20);
  k.ellipse(37, 13, 35, 6, ["s", "d", "D"], [-0.2, -1]);
  k.ellipse(37, 9, 33, 7, ["e", "N", "E", "w"], [-0.3, -1]);
  k.ellipse(37, 9, 24, 5, ["n", "e"], [0, -1]);
  for (let x = 17; x <= 57; x += 10) k.line(x, 5, x - 2, 13, "d");
  k.rect(44, 7, 7, 2, "y");
  k.rect(44, 7, 7, 1, "Y");
  k.rect(50, 7, 1, 4, "y");
  k.outline("o");
  return k.toGrid();
}
export const FLAG_PLATFORM: SpriteSheet = lazy({ name: "Citadel platform", palette: SC_COLOURS }, { idle: () => [flagPlatform()] });

export const SANDBOX_CITADEL: Backdrop = {
  name: "Sandbox Citadel",
  sky: [0x041418, 0x082428, 0x0e3a3c, 0x1a5a56, 0x2e8078, 0x5aa89a, 0xe8c07a],
  specks: { count: 36, color: 0xe6fff8, kind: "stars" },
  horizon: CITADEL_HORIZON,
  ground: { base: 0x1a4a48, stripe: 0x225a58, edge: 0x0a2422 },
  platform: FLAG_PLATFORM,
  props: [
    { sheet: KEY_BOLLARD, x: 100, y: 262, scale: 3 },
    { sheet: KEY_BOLLARD, x: 950, y: 440, scale: 3, flip: true },
    { sheet: KEY_BOLLARD, x: 40, y: 420, scale: 3 },
    { sheet: KEY_BOLLARD, x: 520, y: 292, scale: 2, flip: true },
    { sheet: SEALED_CRATES, x: 340, y: 310, scale: 2 },
    { sheet: SEALED_CRATES, x: 1080, y: 530, scale: 3, flip: true },
    { sheet: SEALED_CRATES, x: 880, y: 330, scale: 2 },
    ...([
      [220, 300], [420, 360], [620, 420], [680, 350], [800, 390], [440, 540], [700, 520], [860, 500], [1000, 400], [-40, 330],
    ] as const).map(([x, y], i) => ({ sheet: FLAGSTONE, x, y, scale: y < 340 ? 2 : 3, flip: i % 2 === 1 })),
  ],
};
