import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Epollet, the Ringwind Gym's trainer creature: a teal chameleon that watches
 * many things at once. Each eye turret swivels on its own (one watching a
 * socket for readiness, the other idling), its tail is curled into a ring,
 * and it only moves when something is ready: on the attack it lashes out a
 * club-tipped tongue. Hurt, it squeezes its turrets shut and its colour
 * washes out. Original design, 64×64.
 */
const palette = {
  o: "#06222c", // outline
  1: "#0e4a5c", // skin ramp (gym cyan), dark → light
  2: "#1a7a94",
  3: "#38b4d2",
  4: "#9ae6f5",
  b: "#a8642a", // belly and tail-ring bands
  B: "#e8a850",
  C: "#ffe0a0",
  y: "#b88a10", // eyes
  Y: "#ffe060",
  e: "#0a0a10",
  t: "#ffffff",
  m: "#5a1428", // mouth and tongue
  M: "#d04a60",
  N: "#f08aa0",
  Z: "#fff6c0",
} as const;

const SKIN = ["1", "2", "3", "4"];
const W = 64;

interface Pose {
  by?: number;
  bx?: number;
  /** where each eye looks, −1 … 1 */
  lookL?: number;
  lookR?: number;
  /** tongue length 0..1 */
  tongue?: number;
  /** tail ring tightness (curl) */
  curl?: number;
  blink?: boolean;
  hurt?: boolean;
  crouch?: number;
  sparks?: boolean;
}

function tailRing(k: PixelCanvas, cx: number, cy: number, r: number, curl: number) {
  // a tail spiralling round: discs along a circle, thinning, with orange bands
  const n = 40;
  const sweep = Math.PI * (1.7 + curl * 0.25);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = -Math.PI * 0.2 + t * sweep;
    const rr = r * (1 - t * 0.25);
    const w = 3.6 - t * 2;
    k.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9, w, w, SKIN);
    if (i % 5 === 2) k.px(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9, "B");
  }
}

function eye(k: PixelCanvas, p: Pose, x: number, y: number, look: number) {
  k.ellipse(x, y, 6, 6, ["1", "2", "3"]); // turret
  k.ellipse(x, y, 4.5, 4.5, p.hurt ? ["t"] : ["1", "2"]);
  if (p.hurt) {
    k.stamp(["e...e", ".e.e.", "..e..", ".e.e.", "e...e"], Math.round(x) - 2, Math.round(y) - 2);
    return;
  }
  if (p.blink) {
    k.line(x - 4, y, x + 4, y, "e");
    return;
  }
  k.ellipse(x, y, 3.5, 3.5, ["y", "Y"]);
  const px = Math.round(x + look * 2);
  k.rect(px - 1, Math.round(y) - 1, 2, 3, "e");
  k.px(px - 2, Math.round(y) - 2, "t");
}

function front(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 32 + (p.bx ?? 0);
  const sq = p.crouch ?? 0;
  tailRing(k, 47 + (p.bx ?? 0), 46 + by, 9, p.curl ?? 0);
  // legs and clamping toes
  for (const s of [-1, 1]) {
    k.ellipse(cx + s * 12, 54 + by + sq, 5, 6, SKIN);
    k.stamp(["BB.BB", "CCCCC"], cx + s * 12 - 2, 58 + by + sq);
  }
  k.ellipse(cx, 42 + by + sq * 0.5, 15, 12 - sq * 0.5, SKIN);
  k.ellipse(cx, 45 + by + sq * 0.5, 8, 8, ["b", "B", "C"]); // belly plate
  for (const y of [42, 46, 50]) k.line(cx - 6, y + by + sq * 0.5, cx + 6, y + by + sq * 0.5, "b");
  // head and casque crest
  const hy = 24 + by + sq;
  k.tube([cx, hy - 8], [cx, hy - 14], [cx + 2, hy - 16], 4, 1.5, SKIN);
  k.ellipse(cx, hy, 12, 9, SKIN);
  eye(k, p, cx - 10, hy - 6, p.lookL ?? 0);
  eye(k, p, cx + 10, hy - 6, p.lookR ?? 0);
  const open = p.tongue ?? 0;
  if (open > 0) {
    k.ellipse(cx, hy + 6, 5, 2 + open * 2, ["m"]);
    // the tongue lashes out toward the viewer's lower right, ending in a club
    const tip: [number, number] = [cx + 4 + open * 18, hy + 8 + open * 22];
    k.tube([cx, hy + 6], [cx + 2 + open * 8, hy + 8 + open * 4], tip, 2, 3, ["m", "M", "N"]);
    k.ellipse(tip[0], tip[1], 3.5, 3.5, ["M", "N"]);
  } else k.line(cx - 5, hy + 5, cx + 5, hy + 5, "e");
  k.px(cx - 2, hy + 1, "e");
  k.px(cx + 2, hy + 1, "e");
  if (p.sparks) for (const [x, y] of [[6, 14], [56, 18], [10, 52]]) k.stamp([".Z.", "ZYZ", ".Z."], x, y);
  k.outline("o");
  return k.toGrid();
}

function back(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 32 + (p.bx ?? 0);
  const sq = p.crouch ?? 0;
  tailRing(k, 18 + (p.bx ?? 0), 50 + by, 10, p.curl ?? 0);
  for (const s of [-1, 1]) {
    k.ellipse(cx + s * 15, 56 + by + sq, 5, 5, SKIN);
    k.stamp(["BB.BB", "CCCCC"], cx + s * 15 - 2, 59 + by + sq);
  }
  // the broad back with a ridge of crest spines
  k.ellipse(cx, 44 + by + sq * 0.5, 17, 14 - sq * 0.5, SKIN);
  for (let i = 0; i < 4; i++) k.stamp([".B.", "BCB"], cx - 1, 32 + by + i * 5 + sq * 0.5);
  const hy = 22 + by + sq;
  k.ellipse(cx, hy, 12, 10, SKIN);
  k.tube([cx, hy - 8], [cx, hy - 15], [cx + 2, hy - 18], 4.5, 1.5, SKIN);
  // the eye turrets seen from behind, swivelled outward
  for (const s of [-1, 1]) {
    k.ellipse(cx + s * 11, hy - 4, 5.5, 5.5, ["1", "2", "3"]);
    if (!p.hurt) k.ellipse(cx + s * (13 + (s > 0 ? (p.lookR ?? 0) : -(p.lookL ?? 0))), hy - 4, 2, 2.5, ["y", "Y"]);
    else k.px(cx + s * 12, hy - 4, "e");
  }
  if (p.sparks) for (const [x, y] of [[6, 14], [56, 18], [10, 52]]) k.stamp([".Z.", "ZYZ", ".Z."], x, y);
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = side === "front" ? front : back;
  return {
    name: `Epollet (${side})`,
    palette,
    // idle: the eyes swivel independently while the body breathes
    idle: [f({ lookL: -1, lookR: 1 }), f({ lookL: 0, lookR: 1, by: 1, curl: 1 }), f({ lookL: 1, lookR: 0, by: 1 }), f({ lookL: 1, lookR: -1, blink: true, curl: 1 })],
    anims: {
      attack: [f({ crouch: 2, lookL: 0, lookR: 0, tongue: 0.01 }), f({ crouch: 1, tongue: 0.6 }), f({ crouch: 0, bx: 2, tongue: 1, sparks: true })],
      hurt: [f({ bx: -3, by: 1, hurt: true, crouch: 2 }), f({ bx: -2, hurt: true, crouch: 1 })],
    },
    fps: { idle: 3, attack: 6, hurt: 6 },
  };
}

export const EPOLLET_ART: CreatureArt = lazy({ id: "epollet", name: "Epollet" }, { front: () => sheet("front"), back: () => sheet("back") });
