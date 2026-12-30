import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Ringwyrm, boss of the Ringwind Gym (modern Linux internals): a cyan wyrm
 * coiled in two stacked rings, a submission queue and a completion queue as
 * in io_uring. Slot dividers run round each ring and amber request packets
 * ride the lower ring one way while the upper ring turns the other way. It
 * strikes by lunging with its jaws open and a burst of packets. Original
 * design, 96×96.
 */
const palette = {
  o: "#06222c", // outline
  1: "#0e4a5c", // hide ramp (gym cyan), dark → light
  2: "#1a7a94",
  3: "#38b4d2",
  4: "#9ae6f5",
  b: "#7a6a44", // belly plates
  B: "#d8c890",
  C: "#f6ecc0",
  f: "#7a2a68", // fins and crest
  F: "#c8508c",
  G: "#f08ab8",
  y: "#b88a10", // eyes and packets
  Y: "#ffe060",
  Z: "#fff6c0",
  e: "#0a0a10",
  t: "#ffffff",
  m: "#5a1428", // mouth
  M: "#d04a60",
} as const;

const W = 96;
const HIDE = ["1", "2", "3", "4"];
const FIN = ["f", "F", "G"];
const STEPS = 72;
const SLOT = 8; // steps per slot

interface Pose {
  by?: number;
  bx?: number;
  /** ring rotation, in steps */
  phase?: number;
  /** head sway in px */
  sway?: number;
  /** strike (0..1): the head drops toward the viewer */
  lunge?: number;
  /** jaw open (0..1) */
  mouth?: number;
  /** head pulled up and back before a strike */
  rear?: number;
  blink?: boolean;
  hurt?: boolean;
  glare?: boolean;
  burst?: boolean;
}

/** One half of a coil: discs along an ellipse from the far side to the near side, then slot dividers and packets. */
function ring(k: PixelCanvas, cx: number, cy: number, rx: number, ry: number, r: number, phase: number, half: "back" | "front") {
  const idx: number[] = [];
  for (let i = 0; i < STEPS; i++) {
    const s = Math.sin((i / STEPS) * Math.PI * 2);
    if (half === "front" ? s >= 0 : s < 0) idx.push(i);
  }
  const pos = (i: number): [number, number, number] => {
    const a = (i / STEPS) * Math.PI * 2;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), a];
  };
  idx.sort((a, b) => Math.sin((a / STEPS) * Math.PI * 2) - Math.sin((b / STEPS) * Math.PI * 2));
  for (const i of idx) {
    const [x, y] = pos(i);
    k.ellipse(x, y, r, r, HIDE);
  }
  for (const i of idx) {
    const [x, y] = pos(i);
    const slot = (((i + phase) % STEPS) + STEPS) % STEPS;
    if (slot % SLOT === 0) k.line(x, y - r * 0.85, x, y + r * 0.85, "1");
    if (slot % SLOT === SLOT / 2 && Math.floor(slot / SLOT) % 3 === 0) k.stamp(["yYy", "YZY", "yYy"], Math.round(x) - 1, Math.round(y) - 2);
    else if (slot % SLOT === SLOT / 2) k.px(x, y + r * 0.35, "B");
  }
}

function eyes(k: PixelCanvas, p: Pose, hx: number, hy: number, big: number) {
  for (const s of [-1, 1]) {
    const ex = hx + s * (8 + big * 0.6);
    const ey = hy - 2;
    k.ellipse(ex, ey, 5.5 + big * 0.3, 5 + big * 0.3, ["1", "2"]);
    if (p.hurt) {
      k.ellipse(ex, ey, 4, 3.5, ["t"]);
      k.stamp(["e...e", ".e.e.", "..e..", ".e.e.", "e...e"], Math.round(ex) - 2, ey - 2);
      continue;
    }
    if (p.blink) {
      k.ellipse(ex, ey, 4.5, 4, ["2", "3"]);
      k.line(ex - 4, ey, ex + 4, ey, "e");
      continue;
    }
    k.ellipse(ex, ey, 4.5, 4, ["y", "Y"]);
    k.rect(Math.round(ex) - 1, ey - 3, 2, 6, "e"); // vertical slit pupil
    k.px(ex - 2, ey - 3, "t");
    if (p.glare)
      for (let x = -5; x <= 5; x++) {
        const y = Math.round(ey - 4 + (x * s) / 2.5);
        k.px(ex + x, y, "1");
        k.px(ex + x, y - 1, "2");
      }
  }
}

function stars(k: PixelCanvas) {
  for (const [x, y] of [[8, 8], [82, 14], [70, 3]]) k.stamp(["Y.Y", ".Z.", "Y.Y"], x, y);
}

function burst(k: PixelCanvas, hx: number, hy: number) {
  const pts: [number, number][] = [[-30, 30], [-22, 44], [28, 32], [20, 46], [-8, 52], [8, 58], [-38, 12], [38, 14]];
  for (const [dx, dy] of pts) k.stamp(["yYy", "YZY", "yYy"], Math.round(hx + dx) - 1, Math.round(hy + dy) - 1);
}

function front(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const bx = p.bx ?? 0;
  const cx = 48 + bx;
  const lunge = p.lunge ?? 0;
  const rear = p.rear ?? 0;
  const ph = p.phase ?? 0;
  const hx = cx + (p.sway ?? 0) * (1 - lunge);
  const hy = 27 + by + lunge * 12 - rear * 5;
  ring(k, cx, 76 + by * 0.5, 38, 10, 8, ph, "back");
  ring(k, cx, 58 + by * 0.5, 24, 7, 6.5, -ph, "back");
  // neck rising out of the upper ring, with belly plates down the front
  const nb: [number, number] = [cx, 62 + by];
  const nt: [number, number] = [hx, hy + 9];
  k.tube(nb, [cx + (hx - cx) * 0.2 - rear * 6, (nb[1] + nt[1]) / 2], nt, 8.5, 7.5, HIDE);
  for (let i = 0; i < 5; i++) {
    const t = 0.15 + i * 0.16;
    const x = nb[0] + (nt[0] - nb[0]) * t;
    const y = nb[1] + (nt[1] - nb[1]) * t;
    if (y < hy + 11 && y > hy + 4) continue;
    k.rect(Math.round(x) - 3, Math.round(y), 7, 2, i % 2 ? "B" : "C");
    k.rect(Math.round(x) - 3, Math.round(y) + 2, 7, 1, "b");
  }
  // head: crest, side fins, skull, jaw, snout
  const rxh = 14 + lunge * 3;
  const ryh = 11 + lunge * 2;
  k.tube([hx, hy - 8], [hx, hy - 14], [hx + 2, hy - 20 - lunge * 2], 4.5, 1.2, FIN);
  for (const s of [-1, 1]) {
    k.tube([hx + s * 10, hy - 4], [hx + s * 18, hy - 8], [hx + s * 22, hy - 16 + rear * 2], 4, 1, FIN);
    k.tube([hx + s * 12, hy + 2], [hx + s * 19, hy + 2], [hx + s * 24, hy + 8], 3.5, 1, FIN);
  }
  const open = p.mouth ?? 0;
  k.ellipse(hx, hy + 8 + open * 4, rxh - 3, 6 + open * 2, HIDE); // lower jaw
  if (open > 0) {
    k.ellipse(hx, hy + 8 + open * 1.5, rxh - 6, 2 + open * 4.5, ["m"]);
    k.ellipse(hx, hy + 11 + open * 3, 5, 2 + open * 1.5, ["m", "M"]);
    for (const s of [-1, 1]) k.stamp([".t.", "ttt"], Math.round(hx + s * 6) - 1, Math.round(hy + 9 + open * 1.5) - 1);
  }
  k.ellipse(hx, hy, rxh, ryh, HIDE);
  k.ellipse(hx, hy + 4, 8, 5, ["2", "3", "4"]); // snout highlight
  k.px(hx - 3, hy + 3, "e");
  k.px(hx + 3, hy + 3, "e");
  eyes(k, p, hx, hy, lunge * 2);
  if (open === 0) k.line(hx - 6, hy + 8, hx + 6, hy + 8, "e");
  ring(k, cx, 58 + by * 0.5, 24, 7, 6.5, -ph, "front");
  ring(k, cx, 76 + by * 0.5, 38, 10, 8, ph, "front");
  if (p.burst) burst(k, hx, hy);
  if (p.hurt) stars(k);
  k.outline("o");
  return k.toGrid();
}

/** From behind: the back of the head and fin crest over the rings, and a tail tip curling out of the lower coil. */
function back(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const bx = p.bx ?? 0;
  const cx = 48 + bx;
  const lunge = p.lunge ?? 0;
  const rear = p.rear ?? 0;
  const ph = p.phase ?? 0;
  const hx = cx + (p.sway ?? 0) * (1 - lunge);
  const hy = 30 + by + lunge * 9 - rear * 5;
  ring(k, cx, 78 + by * 0.5, 40, 10, 8.5, ph, "back");
  k.tube([cx + 34, 84], [cx + 48, 86], [cx + 44 + (p.sway ?? 0), 66], 5, 1.5, HIDE); // tail tip
  ring(k, cx, 62 + by * 0.5, 26, 7.5, 7, -ph, "back");
  const nb: [number, number] = [cx, 66 + by];
  const nt: [number, number] = [hx, hy + 9];
  k.tube(nb, [cx + (hx - cx) * 0.2 - rear * 6, (nb[1] + nt[1]) / 2], nt, 9, 8, HIDE);
  for (let i = 0; i < 4; i++) {
    const t = 0.12 + i * 0.2;
    const x = nb[0] + (nt[0] - nb[0]) * t;
    const y = nb[1] + (nt[1] - nb[1]) * t;
    k.stamp([".G.", "FGF", "fFf"], Math.round(x) - 1, Math.round(y) - 2);
  }
  const rxh = 15 + lunge * 3;
  const ryh = 12 + lunge * 2;
  for (const s of [-1, 1]) k.tube([hx + s * 10, hy - 4], [hx + s * 18, hy - 8], [hx + s * 23, hy - 16 + rear * 2], 4.5, 1, FIN);
  k.ellipse(hx, hy, rxh, ryh, HIDE);
  k.tube([hx, hy - 9], [hx, hy - 15], [hx + 2, hy - 21], 5, 1.2, FIN);
  for (let i = 0; i < 3; i++) k.stamp([".G.", "FGF"], hx - 1, hy - 6 + i * 5);
  // the eyes peeking round the sides of the head
  for (const s of [-1, 1]) k.ellipse(hx + s * (rxh - 2), hy - 1, 2.5, 3.5, p.hurt ? ["1"] : ["y", "Y"]);
  ring(k, cx, 62 + by * 0.5, 26, 7.5, 7, -ph, "front");
  ring(k, cx, 78 + by * 0.5, 40, 10, 8.5, ph, "front");
  if (p.burst) burst(k, hx, hy - 20);
  if (p.hurt) stars(k);
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = side === "front" ? front : back;
  return {
    name: `Ringwyrm (${side})`,
    palette,
    // idle: the lower ring turns one way and the upper the other, the head sways and blinks
    idle: [f({ phase: 0 }), f({ phase: 2, sway: 1, by: 1 }), f({ phase: 4, sway: 2, by: 1 }), f({ phase: 6, sway: 1, blink: true })],
    anims: {
      attack: [f({ phase: 2, rear: 1, by: -1, glare: true }), f({ phase: 4, lunge: 0.7, mouth: 0.7, glare: true }), f({ phase: 6, lunge: 1, mouth: 1, glare: true, burst: true })],
      hurt: [f({ phase: 0, bx: -5, by: 2, hurt: true, sway: -3, mouth: 0.4 }), f({ phase: 0, bx: -3, by: 1, hurt: true, sway: -2 })],
    },
    fps: { idle: 4, attack: 6, hurt: 6 },
  };
}

export const RINGWYRM_ART: CreatureArt = lazy({ id: "ringwyrm", name: "Ringwyrm", boss: true }, { front: () => sheet("front"), back: () => sheet("back") });
