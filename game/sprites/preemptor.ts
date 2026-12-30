import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Preemptor, the League's Elite of the Scheduler: a regal indigo beetle-knight
 * whose shell is banded like a multilevel run queue (three gold stripes). A
 * three-horn crown sits on its head, one hand holds a stopwatch (the time
 * slice) and the other a great gavel that brings down on whoever is running.
 * On the attack the gavel swings over its head and slams. Original, 96×96.
 */
const palette = {
  o: "#0c0a1e", // outline
  1: "#1c1a4a", // shell ramp, dark → light
  2: "#34308a",
  3: "#5850c8",
  4: "#a8a4f4",
  g: "#8a5a10", // gold ramp
  G: "#d89a22",
  y: "#ffd860",
  Y: "#fff4b8",
  w: "#6a4a30", // wooden gavel handle
  W: "#a07850",
  f: "#e8e4f0", // watch face
  h: "#2a1a40",
  e: "#ff6a3a", // eyes
  E: "#ffe0a0",
  m: "#08061a",
  t: "#ffffff",
  R: "#ff5a4a",
} as const;

const W = 96;
const SHELL = ["1", "2", "3", "4"];
const GOLD = ["g", "G", "y", "Y"];

interface Pose {
  by?: number;
  bx?: number;
  /** gavel angle: 0 resting on shoulder, 1 raised overhead, 2 slammed forward */
  swing?: number;
  /** watch hand tick 0..3 */
  tick?: number;
  blink?: boolean;
  hurt?: boolean;
  flash?: boolean;
  /** crown horn sway */
  sway?: number;
}

function body(k: PixelCanvas, cx: number, by: number, p: Pose, face = true) {
  // feet
  for (const s of [-1, 1]) {
    k.ellipse(cx + s * 13, 86 + by * 0, 9, 5, SHELL);
    k.rect(cx + s * 13 - 4, 86, 8, 1, "G");
  }
  // shell
  k.ellipse(cx, 58 + by, 27, 27, SHELL);
  // run-queue stripes, drawn only where the shell is
  for (const [y, c] of [[48, "G"], [58, "y"], [68, "G"]] as const) {
    for (let x = cx - 26; x <= cx + 26; x++) {
      const dy = y + by - (58 + by);
      const half = Math.sqrt(Math.max(0, 27 * 27 - dy * dy)) - 1;
      if (Math.abs(x - cx) <= half) {
        k.px(x, y + by, p.flash ? "Y" : c);
        k.px(x, y + by + 1, "g");
      }
    }
  }
  // head
  const hy = 28 + by;
  k.ellipse(cx, hy, 15, 14, SHELL);
  if (face) k.ellipse(cx, hy + 1, 10, 7, ["m"]);
  // crown: three horns, centre tallest
  for (const [dx, h] of [[-9, 14], [0, 20], [9, 14]] as const) {
    const sw = (p.sway ?? 0) * (dx === 0 ? 0 : Math.sign(dx));
    k.tube([cx + dx, hy - 10], [cx + dx + sw, hy - 10 - h / 2], [cx + dx + sw * 2, hy - 10 - h], 3.2, 1, GOLD);
  }
  k.ellipse(cx, hy - 10, 11, 3, GOLD);
}

function eyes(k: PixelCanvas, cx: number, by: number, p: Pose) {
  const hy = 28 + by;
  for (const s of [-1, 1]) {
    const ex = cx + s * 5;
    if (p.hurt) k.stamp(["t...t", ".t.t.", "..t..", ".t.t.", "t...t"], ex - 2, hy - 1);
    else if (p.blink) k.line(ex - 2, hy + 1, ex + 2, hy + 1, "e");
    else {
      k.ellipse(ex, hy + 1, 2.4, 2.4, ["e", "e", "E"]);
    }
  }
}

function watch(k: PixelCanvas, x: number, y: number, tick: number) {
  k.ellipse(x, y, 8, 8, GOLD);
  k.ellipse(x, y, 6, 6, ["f"]);
  const a = (tick * Math.PI) / 2;
  k.line(x, y, x + Math.sin(a) * 5, y - Math.cos(a) * 5, "h");
  k.px(x, y - 8, "Y");
  k.rect(x - 1, y - 11, 3, 3, "G");
}

function gavel(k: PixelCanvas, x: number, y: number, swing: number, flash: boolean) {
  // handle from the hand, head at the far end; angle by swing
  const ang = [0.2, 0.15, 0.9][swing]; // radians from vertical, + = forward (left on screen)
  const len = 26;
  const hx = x - Math.sin(ang) * len;
  const hy = y - Math.cos(ang) * len;
  for (let i = -1; i <= 1; i++) k.line(x + i, y, hx + i, hy, i === 0 ? "W" : "w");
  // head: a block perpendicular to the handle
  const px = Math.cos(ang);
  const py = -Math.sin(ang);
  for (let t = -9; t <= 9; t += 0.5)
    for (let u = -6; u <= 6; u += 0.5) {
      const sx = hx + px * t + Math.sin(ang) * -u;
      const sy = hy + py * t + Math.cos(ang) * -u;
      k.px(sx, sy, flash ? "Y" : u < -3 ? "y" : u > 3 ? "g" : "G");
    }
}

function front(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  body(k, cx, by, p);
  eyes(k, cx, by, p);
  // left arm holds the stopwatch
  k.tube([cx - 22, 52 + by], [cx - 33, 60 + by], [cx - 31, 72 + by], 6, 5, SHELL);
  watch(k, cx - 32, 76 + by, p.tick ?? 0);
  // right arm and gavel
  const sw = p.swing ?? 0;
  const hand = ([[cx + 29, 68 + by], [cx + 28, 40 + by], [cx - 16, 66 + by]] as [number, number][])[sw];
  k.tube([cx + 22, 50 + by], [cx + 30, 56 + by], hand, 6, 5, SHELL);
  gavel(k, hand[0], hand[1], sw, !!p.flash);
  if (p.flash) for (let i = 0; i < 3; i++) k.line(cx - 40 + i * 6, 12 + i * 12, cx - 22, 28 + i * 12, "t");
  if (p.hurt) for (const [x, y] of [[8, 14], [82, 22]]) k.stamp(["R.R", ".Y.", "R.R"], x, y);
  k.outline("o");
  return k.toGrid();
}

function back(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  body(k, cx, by, p, false);
  // back of the head: no face, a gold seam; wing-case seam down the shell
  k.line(cx, 42 + by, cx, 84 + by, "g");
  k.line(cx + 1, 42 + by, cx + 1, 84 + by, "1");
  for (const s of [-1, 1]) k.tube([cx + s * 24, 52 + by], [cx + s * 33, 60 + by], [cx + s * 31, 72 + by], 6, 5, SHELL);
  // gavel slung across the shell
  gavel(k, cx + 29, 70 + by, 0, !!p.flash);
  if (p.hurt) for (const [x, y] of [[8, 14], [82, 22]]) k.stamp(["R.R", ".Y.", "R.R"], x, y);
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = side === "front" ? front : back;
  return {
    name: `Preemptor (${side})`,
    palette,
    // idle: crown sways, the watch ticks, a blink
    idle: [f({ tick: 0 }), f({ by: -1, sway: 1, tick: 1 }), f({ by: -2, sway: 2, tick: 2 }), f({ by: -1, sway: 1, tick: 3, blink: true })],
    anims: {
      attack: [f({ swing: 1, by: 1, tick: 1 }), f({ swing: 1, by: -2, bx: 1, tick: 2, flash: true }), f({ swing: 2, bx: -4, by: 2, tick: 3, flash: true })],
      hurt: [f({ bx: 5, by: 2, hurt: true, sway: 2 }), f({ bx: 3, by: 1, hurt: true })],
    },
    fps: { idle: 4, attack: 6, hurt: 6 },
  };
}

export const PREEMPTOR_ART: CreatureArt = lazy({ id: "preemptor", name: "Preemptor", boss: true }, { front: () => sheet("front"), back: () => sheet("back") });
