import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Twinlatch, the League's Elite of Concurrency: two serpent heads growing out of
 * one great padlock. Each head is a thread with a mind of its own, and they bob
 * out of step. Only the rose head holds the key; the teal head waits and glares.
 * On the attack the shackle springs open and both strike at once. Original, 96×96.
 */
const palette = {
  o: "#0a0818", // outline
  1: "#5a1438", // rose thread, dark → light
  2: "#a82860",
  3: "#e8508a",
  4: "#ffa8c4",
  5: "#0c3a58", // teal thread
  6: "#14707c",
  7: "#22b4b0",
  8: "#98f0d8",
  g: "#6a4210", // brass
  G: "#b47c1c",
  y: "#f0bc3c",
  Y: "#ffe89a",
  s: "#3a3a54", // steel
  S: "#6c6e90",
  w: "#aab0cc",
  W: "#e8ecf8",
  e: "#ffd84a", // eyes
  R: "#ff5a4a",
  t: "#ffffff",
} as const;

const W = 96;
const ROSE = ["1", "2", "3", "4"];
const TEAL = ["5", "6", "7", "8"];
const BRASS = ["g", "G", "y", "Y"];
const STEEL = ["s", "S", "w", "W"];

interface Pose {
  /** head bobs: rose (left) and teal (right) */
  l?: number;
  r?: number;
  by?: number;
  bx?: number;
  /** 0 rest, 1 reared back, 2 striking */
  strike?: number;
  open?: boolean;
  blinkL?: boolean;
  blinkR?: boolean;
  hurt?: boolean;
  glow?: boolean;
}

function shackle(k: PixelCanvas, cx: number, by: number, open: boolean) {
  const lift = open ? 9 : 0;
  k.tube([cx - 15, 54 + by], [cx - 16, 31 + by - lift], [cx, 31 + by - lift], 4.5, 4.5, STEEL);
  k.tube([cx, 31 + by - lift], [cx + 16, 31 + by - lift], [cx + 15, 54 + by - lift * 2], 4.5, 4.5, STEEL);
  if (open) k.rect(cx + 11, 49 + by, 9, 4, "s");
}

function body(k: PixelCanvas, cx: number, by: number) {
  const y = 52 + by;
  // feet
  for (const s of [-1, 1]) {
    k.ellipse(cx + s * 17, 87, 10, 6, BRASS);
    for (const d of [-6, 0, 6]) k.rect(cx + s * 17 + d - 1, 90, 3, 3, "W");
  }
  // the lock case: a rounded brass block lit from the top left
  k.rect(cx - 25, y + 3, 50, 28, "G");
  k.rect(cx - 22, y, 44, 34, "G");
  k.rect(cx - 22, y + 2, 41, 4, "y");
  k.rect(cx - 23, y + 4, 4, 24, "y");
  k.rect(cx - 19, y + 3, 22, 2, "Y");
  k.rect(cx - 20, y + 29, 42, 5, "g");
  k.rect(cx + 19, y + 6, 6, 26, "g");
  for (const [dx, dy] of [[-18, 8], [18, 8], [-18, 26], [18, 26]]) k.ellipse(cx + dx, y + dy, 2.5, 2.5, STEEL);
}

function keyhole(k: PixelCanvas, cx: number, by: number, glow: boolean) {
  const y = 66 + by;
  k.ellipse(cx, y + 1, 9, 9, STEEL);
  k.ellipse(cx, y - 1, 4, 4, glow ? ["t"] : ["o"]);
  k.rect(cx - 2, y + 1, 5, 8, glow ? "t" : "o");
  if (glow) k.ellipse(cx, y, 2, 2, ["e"]);
}

/** One neck and head. `s` is -1 for the rose thread and 1 for the teal one. */
function serpent(k: PixelCanvas, cx: number, by: number, s: -1 | 1, p: Pose, face: boolean) {
  const ramp = s < 0 ? ROSE : TEAL;
  const bob = (s < 0 ? p.l : p.r) ?? 0;
  const st = p.strike ?? 0;
  const hx = cx + s * [30, 33, 19][st] + (p.hurt ? s * 1 : 0);
  const hy = [27, 20, 42][st] + bob + by + (p.hurt ? 4 : 0);
  k.tube([cx + s * 19, 58 + by], [cx + s * 46, 46 + by], [hx, hy + 4], 9, 7, ramp);
  // belly bands on the neck
  for (const [dx, dy] of [[31, 53], [33, 46]]) k.rect(cx + s * dx - 2, dy + by, 5, 1, ramp[0]);
  // horn and crest
  k.tube([hx + s * 6, hy - 6], [hx + s * 13, hy - 11], [hx + s * 11, hy - 19], 3, 1, BRASS);
  k.tube([hx + s * 9, hy + 1], [hx + s * 15, hy], [hx + s * 17, hy - 6], 2.5, 1, ramp);
  k.ellipse(hx, hy, 12, 10, ramp);
  // snout points at the foe side (inward)
  k.ellipse(hx - s * 9, hy + 3, 8, 6, ramp);
  if (!face) return;
  const ex = hx - s * 1;
  const blink = s < 0 ? p.blinkL : p.blinkR;
  if (p.hurt) k.stamp(["o...o", ".o.o.", "..o..", ".o.o.", "o...o"], ex - 2, hy - 5);
  else if (blink) k.line(ex - 3, hy - 2, ex + 3, hy - 2, "o");
  else {
    k.rect(ex - 2, hy - 4, 5, 5, "e");
    k.rect(ex - s - 1, hy - 3, 2, 4, "o");
    k.px(ex - 2, hy - 4, "t");
    // brow: the waiting head frowns
    if (s > 0) k.line(ex - 4, hy - 8, ex + 3, hy - 5, "o");
    else k.line(ex - 3, hy - 6, ex + 3, hy - 7, "o");
  }
  // mouth, open when striking
  const mx = hx - s * 11;
  k.px(mx - s * 3, hy + 1, "o");
  if (st === 2 || p.hurt) {
    k.ellipse(mx, hy + 6, 5, 3.5, ["o"]);
    k.rect(mx - 3, hy + 3, 2, 3, "t");
    k.rect(mx + 2, hy + 3, 2, 3, "t");
    k.rect(mx - 1, hy + 8, 3, 2, "R");
  } else {
    k.line(mx - 6, hy + 6, mx + 6, hy + 5, "o");
    k.rect(mx - 2, hy + 6, 2, 2, "t");
  }
}

/** The key: only the rose head has it. */
function key(k: PixelCanvas, cx: number, by: number, p: Pose) {
  const st = p.strike ?? 0;
  const x = cx - [30, 33, 19][st] + 11;
  const y = [27, 20, 42][st] + (p.l ?? 0) + by + 10;
  k.ellipse(x, y + 1, 4, 4, BRASS);
  k.px(x, y + 1, "o");
  k.rect(x - 1, y + 5, 3, 11, "y");
  k.rect(x + 2, y + 11, 3, 2, "y");
  k.rect(x + 2, y + 14, 3, 2, "Y");
}

function sparks(k: PixelCanvas, at: [number, number][], c: string) {
  for (const [x, y] of at) k.stamp([`.${c}.`, `${c}t${c}`, `.${c}.`], x, y);
}

function draw(p: Pose, side: "front" | "back"): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  const front = side === "front";
  if (!front) k.tube([cx, 80 + by], [cx + 40, 92], [cx + 42, 70 + by], 7, 2, ROSE);
  shackle(k, cx, by, !!p.open);
  body(k, cx, by);
  if (front) keyhole(k, cx, by, !!p.glow);
  else {
    // the back plate: a seam, vents and an owner tag
    k.line(cx, 56 + by, cx, 80 + by, "g");
    for (let i = 0; i < 4; i++) k.rect(cx - 12, 62 + by + i * 5, 25, 2, "g");
    k.rect(cx - 6, 76 + by, 13, 6, p.glow ? "t" : "W");
  }
  serpent(k, cx, by, -1, p, front);
  serpent(k, cx, by, 1, p, front);
  if (front) key(k, cx, by, p);
  if (p.strike === 2) sparks(k, [[45, 24], [30, 14], [62, 16]], "Y");
  if (p.hurt) sparks(k, [[14, 4], [76, 8], [46, 40]], "R");
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = (p: Pose) => draw(p, side);
  return {
    name: `Twinlatch (${side})`,
    palette,
    // idle: the two heads bob out of step and blink at different times
    idle: [f({ l: 0, r: 2 }), f({ l: 1, r: 1, blinkL: true }), f({ l: 2, r: 0, glow: true }), f({ l: 1, r: 1, blinkR: true })],
    anims: {
      attack: [f({ strike: 1, by: 1 }), f({ strike: 1, open: true, glow: true, by: 2 }), f({ strike: 2, open: true, glow: true, by: -1 })],
      hurt: [f({ bx: 1, by: 3, hurt: true }), f({ bx: -1, by: 1, hurt: true, l: 2, r: 2 })],
    },
    fps: { idle: 4, attack: 6, hurt: 6 },
  };
}

export const TWINLATCH_ART: CreatureArt = lazy({ id: "twinlatch", name: "Twinlatch", boss: true }, { front: () => sheet("front"), back: () => sheet("back") });
