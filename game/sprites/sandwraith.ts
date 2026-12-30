import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Sandwraith, boss of the isolation gym: a hooded teal phantom whose cloak
 * is layered like nested namespaces (three stacked hems). Its chest is a
 * barred cage (the seccomp filter) around a glowing keyhole, and one sleeve
 * holds a great steel key. On the attack the key thrusts forward and the
 * bars flash. Original design, 96×96.
 */
const palette = {
  o: "#06201e", // outline
  1: "#0e3a3a", // cloak ramp (gym teal), dark → light
  2: "#1f7068",
  3: "#3ab0a0",
  4: "#9ff0dc",
  s: "#7a8aa8", // key steel
  S: "#b8c8e0",
  T: "#f0f6ff",
  r: "#a02a1e", // glow: eyes, keyhole
  R: "#ff5a4a",
  Y: "#ffd0b0",
  e: "#04100e",
  t: "#ffffff",
} as const;

const W = 96;
const CLOAK = ["1", "2", "3", "4"];
const STEEL = ["s", "S", "T"];
const GLOW = ["r", "R", "Y"];

interface Pose {
  by?: number;
  bx?: number;
  /** hem sway in px */
  sway?: number;
  /** key thrust 0 (held) … 1 (lunged) */
  thrust?: number;
  blink?: boolean;
  hurt?: boolean;
  flash?: boolean;
  /** keyhole glow 0..2 */
  glow?: number;
}

function cloak(k: PixelCanvas, cx: number, by: number, sway: number) {
  // three nested shells: outer widest, each inner one shorter
  for (const [i, w] of [[0, 30], [1, 24], [2, 18]] as const) {
    const top = 34 + i * 6 + by;
    k.tube([cx, top], [cx, top + 22], [cx, 84 - i * 5 + by], w * 0.55, w, CLOAK);
    // ragged hem
    const hy = 84 - i * 5 + by;
    for (let x = -w; x <= w; x += 6) k.ellipse(cx + x + (x % 12 === 0 ? sway : -sway), hy + 2, 3.2, 3.4, CLOAK);
  }
}

function front(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  cloak(k, cx, by, p.sway ?? 0);
  // hood and the dark face inside it
  const hy = 28 + by;
  k.tube([cx, hy - 14], [cx - 3, hy - 22], [cx - 2, hy - 28], 12, 3, CLOAK);
  k.ellipse(cx, hy, 17, 17, CLOAK);
  k.ellipse(cx, hy + 2, 11, 12, ["e"]);
  for (const s of [-1, 1]) {
    const ex = cx + s * 5;
    if (p.hurt) k.stamp(["t...t", ".t.t.", "..t..", ".t.t.", "t...t"], ex - 2, hy - 1);
    else if (p.blink) k.line(ex - 2, hy + 1, ex + 2, hy + 1, "r");
    else k.ellipse(ex, hy + 1, 2.6, 3, GLOW);
  }
  // barred chest cage around a keyhole
  k.ellipse(cx, 56 + by, 12, 13, ["1", "e", "e"]);
  for (const x of [-9, -5, 5, 9]) k.line(cx + x, 46 + by, cx + x, 66 + by, p.flash ? "T" : "s");
  for (const y of [47, 65]) k.line(cx - 10, y + by, cx + 10, y + by, p.flash ? "T" : "S");
  const g = p.glow ?? 1;
  k.ellipse(cx, 54 + by, 3 + g * 0.8, 3 + g * 0.8, GLOW);
  k.rect(cx - 1, 57 + by, 3, 6, "R");
  // left sleeve hangs empty, right sleeve holds the key
  k.tube([cx - 17, 44 + by], [cx - 26, 56 + by], [cx - 24, 70 + by], 6, 5, CLOAK);
  k.ellipse(cx - 24, 72 + by, 4, 4, ["2", "3", "4"]);
  const th = p.thrust ?? 0;
  const hx = cx + 24 + th * 12;
  const hyy = 62 + by - th * 14;
  k.tube([cx + 17, 44 + by], [cx + 26, 52 + by], [hx, hyy], 6, 5, CLOAK);
  // key: shaft, ring bow, two teeth
  k.line(hx, hyy, hx, hyy - 26, "S");
  k.line(hx + 1, hyy, hx + 1, hyy - 26, "s");
  k.ellipse(hx, hyy - 31, 6, 6, STEEL);
  k.ellipse(hx, hyy - 31, 2, 2, ["e"]);
  k.rect(hx + 1, hyy - 7, 6, 3, "S");
  k.rect(hx + 1, hyy - 13, 4, 3, "S");
  k.ellipse(hx, hyy, 4, 4, CLOAK);
  if (p.flash) for (let i = 0; i < 3; i++) k.line(cx - 40 + i * 6, 20 + i * 14, cx - 20, 36 + i * 14, "t");
  if (p.hurt) for (const [x, y] of [[8, 14], [82, 20]]) k.stamp(["R.R", ".Y.", "R.R"], x, y);
  k.outline("o");
  return k.toGrid();
}

function back(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  cloak(k, cx, by, p.sway ?? 0);
  const hy = 29 + by;
  k.tube([cx, hy - 14], [cx - 3, hy - 22], [cx - 2, hy - 28], 12, 3, CLOAK);
  k.ellipse(cx, hy, 17, 17, CLOAK);
  // hood seam and a glowing ring-bow of the key on the back
  k.line(cx, hy - 14, cx, hy + 14, "1");
  for (const s of [-1, 1]) k.tube([cx + s * 18, 46 + by], [cx + s * 26, 58 + by], [cx + s * 24, 72 + by], 6, 5, CLOAK);
  k.ellipse(cx, 58 + by, 7, 7, STEEL);
  k.ellipse(cx, 58 + by, 3, 3, ["e"]);
  k.rect(cx - 1, 64 + by, 3, 10, "S");
  for (const y of [74, 69]) k.rect(cx + 2, y + by, 5, 2, "S");
  if (p.hurt) for (const [x, y] of [[8, 14], [82, 20]]) k.stamp(["R.R", ".Y.", "R.R"], x, y);
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = side === "front" ? front : back;
  return {
    name: `Sandwraith (${side})`,
    palette,
    // idle: the cloak hems drift, the keyhole pulses, a blink
    idle: [f({ glow: 1 }), f({ by: -1, sway: 1, glow: 1.5 }), f({ by: -2, sway: 2, glow: 2 }), f({ by: -1, sway: 1, glow: 1, blink: true })],
    anims: {
      attack: [f({ thrust: 0, by: 1, glow: 2 }), f({ thrust: 0.6, bx: 1, by: -1, glow: 2, flash: true }), f({ thrust: 1, bx: 3, by: -2, glow: 0, flash: true })],
      hurt: [f({ bx: -5, by: 2, hurt: true, glow: 0, sway: 2 }), f({ bx: -3, by: 1, hurt: true, glow: 0.5 })],
    },
    fps: { idle: 4, attack: 6, hurt: 6 },
  };
}

export const SANDWRAITH_ART: CreatureArt = lazy({ id: "sandwraith", name: "Sandwraith", boss: true }, { front: () => sheet("front"), back: () => sheet("back") });
