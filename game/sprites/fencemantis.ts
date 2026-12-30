import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Fencemantis, boss of the memory-model gym: a violet praying mantis. Its two
 * scythe arms are the two halves of a fence: the left blade (acquire) cuts
 * what comes after it, the right blade (release) holds back what came before.
 * Between them floats an amber orb, the value a compare-and-swap guards. Its
 * wings are ruled in a grid of 64-byte cache lines. On the attack the
 * scythes sweep apart and slash across. Original design, 96×96.
 */
const palette = {
  o: "#1a0a2c", // outline
  1: "#3a1a6a", // shell ramp (gym violet), dark → light
  2: "#6a38b0",
  3: "#9a64e0",
  4: "#d2b0fa",
  s: "#7a8aa8", // scythe steel
  S: "#b8c8e0",
  T: "#f0f6ff",
  w: "#2a5a78", // wing membrane
  W: "#58a0c0",
  V: "#a8e0f0",
  y: "#b8780a", // orb and eyes
  Y: "#ffc83a",
  Z: "#fff2b0",
  e: "#0a0a10",
  t: "#ffffff",
  m: "#5a1428",
} as const;

const W = 96;
const SHELL = ["1", "2", "3", "4"];
const STEEL = ["s", "S", "T"];

interface Pose {
  by?: number;
  bx?: number;
  /** scythe sweep 0 (folded) … 1 (flung wide) */
  swing?: number;
  /** wings fluttering 0..1 */
  flutter?: number;
  /** head tilt in px */
  tilt?: number;
  blink?: boolean;
  hurt?: boolean;
  slash?: boolean;
  /** orb brightness 0..2 */
  orb?: number;
}

function wings(k: PixelCanvas, cx: number, cy: number, spread: number) {
  for (const s of [-1, 1]) {
    k.ellipse(cx + s * (18 + spread), cy, 14 + spread * 0.5, 30, ["w", "W", "V"]);
    // cache-line ruling
    for (let y = -24; y <= 24; y += 8) k.line(cx + s * (6 + spread * 0.3), cy + y, cx + s * (32 + spread), cy + y, "w");
    for (let x = 10; x <= 28; x += 9) k.line(cx + s * (x + spread * 0.5), cy - 26, cx + s * (x + spread * 0.5), cy + 26, "w");
  }
}

function eyes(k: PixelCanvas, p: Pose, hx: number, hy: number) {
  for (const s of [-1, 1]) {
    const ex = hx + s * 9;
    k.ellipse(ex, hy - 1, 5, 6, ["y", "Y", "Z"]);
    if (p.hurt) {
      k.ellipse(ex, hy - 1, 4, 5, ["t"]);
      k.stamp(["e...e", ".e.e.", "..e..", ".e.e.", "e...e"], Math.round(ex) - 2, hy - 3);
    } else if (p.blink) k.line(ex - 4, hy - 1, ex + 4, hy - 1, "e");
    else {
      k.rect(Math.round(ex) - 1, hy - 4, 2, 6, "e");
      k.px(ex - 2, hy - 4, "t");
    }
  }
}

function scythe(k: PixelCanvas, s: number, cx: number, p: Pose, back: boolean) {
  const sw = p.swing ?? 0;
  const sy = 44 + (p.by ?? 0);
  const shoulder: [number, number] = [cx + s * 7, sy];
  const elbow: [number, number] = [cx + s * (22 + sw * 14), 33 + sw * 4 + (p.by ?? 0)];
  const tip: [number, number] = [cx + s * (13 + sw * 26), 66 - sw * 6 + (p.by ?? 0)];
  k.tube(shoulder, [(shoulder[0] + elbow[0]) / 2 + s * 2, sy - 8], elbow, 5.5, 4.5, SHELL);
  k.tube(elbow, [elbow[0] + s * 3, (elbow[1] + tip[1]) / 2], tip, 4.5, 1.2, back ? SHELL : STEEL);
  if (back) return;
  // teeth along the inner edge of the blade
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const x = elbow[0] + (tip[0] - elbow[0]) * t - s * 4 * (1 - t);
    const y = elbow[1] + (tip[1] - elbow[1]) * t;
    k.stamp(s < 0 ? ["T.", "TT"] : [".T", "TT"], Math.round(x) - (s < 0 ? 0 : 1), Math.round(y));
  }
  if (p.slash) for (let i = 0; i < 3; i++) k.line(cx + s * 44, 36 + i * 8, cx + s * 20, 70 + i * 3, "t");
}

function front(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  wings(k, cx, 52 + by, (p.flutter ?? 0) * 5);
  // abdomen with banded plates, legs, thorax
  for (const s of [-1, 1]) {
    k.tube([cx + s * 6, 66 + by], [cx + s * 20, 70 + by], [cx + s * 26, 90], 3.5, 2, SHELL);
    k.tube([cx + s * 5, 72 + by], [cx + s * 13, 78 + by], [cx + s * 14, 92], 3.5, 2, SHELL);
  }
  k.ellipse(cx, 74 + by, 13, 15, SHELL);
  for (const y of [68, 74, 80]) k.line(cx - 9, y + by, cx + 9, y + by, "1");
  k.tube([cx, 66 + by], [cx, 54 + by], [cx, 40 + by], 8, 6, SHELL);
  // head: wedge skull, narrow chin, antennae
  const hx = cx + (p.tilt ?? 0);
  const hy = 27 + by;
  k.line(hx - 4, hy - 8, hx - 14, hy - 22, "3");
  k.line(hx + 4, hy - 8, hx + 14, hy - 22, "3");
  k.px(hx - 14, hy - 23, "Y");
  k.px(hx + 14, hy - 23, "Y");
  k.ellipse(hx, hy + 4, 7, 8, SHELL);
  k.ellipse(hx, hy - 1, 13, 9, SHELL);
  eyes(k, p, hx, hy);
  k.line(hx - 3, hy + 9, hx + 3, hy + 9, "m");
  for (const s of [-1, 1]) scythe(k, s, cx, p, false);
  // the guarded value between the blades
  const orb = p.orb ?? 1;
  k.ellipse(cx, 58 + by, 5 + orb, 5 + orb, ["y", "Y", "Z"]);
  if (p.hurt) for (const [x, y] of [[8, 12], [82, 18]]) k.stamp(["Y.Y", ".Z.", "Y.Y"], x, y);
  k.outline("o");
  return k.toGrid();
}

function back(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  for (const s of [-1, 1]) {
    k.tube([cx + s * 8, 70 + by], [cx + s * 22, 76 + by], [cx + s * 28, 91], 3.5, 2, SHELL);
    scythe(k, s, cx, { ...p, slash: false }, true);
  }
  k.ellipse(cx, 76 + by, 14, 16, SHELL);
  for (const y of [70, 77, 84]) k.line(cx - 10, y + by, cx + 10, y + by, "1");
  k.tube([cx, 68 + by], [cx, 56 + by], [cx, 42 + by], 8, 7, SHELL);
  const hx = cx + (p.tilt ?? 0);
  const hy = 30 + by;
  k.line(hx - 4, hy - 8, hx - 14, hy - 22, "3");
  k.line(hx + 4, hy - 8, hx + 14, hy - 22, "3");
  k.ellipse(hx, hy, 12, 10, SHELL);
  for (const s of [-1, 1]) k.ellipse(hx + s * 11, hy - 2, 3, 5, p.hurt ? ["1"] : ["y", "Y"]);
  // wings folded over the back, ruled like cache lines
  const sp = (p.flutter ?? 0) * 5;
  for (const s of [-1, 1]) {
    k.ellipse(cx + s * (9 + sp), 66 + by, 10 + sp * 0.4, 26, ["w", "W", "V"]);
    for (let y = -18; y <= 20; y += 8) k.line(cx + s * (3 + sp * 0.3), 66 + by + y, cx + s * (17 + sp), 66 + by + y, "w");
  }
  if (p.hurt) for (const [x, y] of [[8, 12], [82, 18]]) k.stamp(["Y.Y", ".Z.", "Y.Y"], x, y);
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = side === "front" ? front : back;
  return {
    name: `Fencemantis (${side})`,
    palette,
    // idle: the blades sway, the wings quiver, the orb pulses
    idle: [f({ orb: 1 }), f({ by: 1, swing: 0.1, flutter: 0.5, orb: 1.5, tilt: 1 }), f({ by: 1, swing: 0.15, flutter: 1, orb: 2, tilt: 2 }), f({ swing: 0.05, flutter: 0.5, orb: 1, blink: true })],
    anims: {
      attack: [f({ swing: 0, by: -2, flutter: 1, orb: 2 }), f({ swing: 0.8, by: 1, bx: 1, flutter: 1, orb: 0 }), f({ swing: 1, by: 2, bx: 2, slash: true, orb: 0 })],
      hurt: [f({ bx: -5, by: 2, hurt: true, swing: 0.4, orb: 0 }), f({ bx: -3, by: 1, hurt: true, swing: 0.2, orb: 1 })],
    },
    fps: { idle: 4, attack: 6, hurt: 6 },
  };
}

export const FENCEMANTIS_ART: CreatureArt = lazy({ id: "fencemantis", name: "Fencemantis", boss: true }, { front: () => sheet("front"), back: () => sheet("back") });
