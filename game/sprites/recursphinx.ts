import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Recursphinx, the League Champion: a seated stone sphinx that answers every
 * answer with another question. Its striped headdress carries a processor die
 * for a crown, the amulet on its chest holds a smaller sphinx (which holds a
 * smaller one still), and its tail curls into a question mark. On the attack
 * the wings fan out and the eyes blaze. Original, 96×96.
 */
const palette = {
  o: "#140c20", // outline
  1: "#6a4a38", // sandstone, dark → light
  2: "#a87850",
  3: "#d8a868",
  4: "#f8d89c",
  5: "#1c1a5c", // indigo cloth
  6: "#34329c",
  7: "#5a64d8",
  g: "#8a5a10", // gold
  G: "#cc921c",
  y: "#f8c83c",
  Y: "#fff0a0",
  c: "#14606c", // jade feathers
  C: "#22a098",
  j: "#78e0c0",
  e: "#50f0ff", // eyes
  R: "#ff5a5a",
  t: "#ffffff",
} as const;

const W = 96;
const STONE = ["1", "2", "3", "4"];
const GOLD = ["g", "G", "y", "Y"];
const CLOTH = ["5", "6", "7"];

interface Pose {
  by?: number;
  bx?: number;
  /** wing spread: 0 folded .. 2 fanned */
  wing?: number;
  tail?: number;
  blink?: boolean;
  open?: boolean;
  blaze?: boolean;
  hurt?: boolean;
}

/** Three layered feathers per side, fanning upwards with `wing`. */
function wings(k: PixelCanvas, cx: number, by: number, w: number) {
  for (const s of [-1, 1]) {
    const lift = w * 11;
    const out = w * 3;
    const feathers: [number, number, string[]][] = [
      [38 + out, 36 - lift, ["c", "C", "j"]],
      [41 + out, 49 - lift * 0.7, ["c", "C", "j"]],
      [40 + out, 62 - lift * 0.4, ["c", "C"]],
    ];
    for (const [dx, y, ramp] of feathers) {
      k.tube([cx + s * 14, 62 + by], [cx + s * (dx - 6), y + by - 2], [cx + s * dx, y + by], 7, 2, ramp);
      // a dark shaft with barbs, so it reads as a feather
      const ex = cx + s * dx;
      const ey = y + by;
      k.line(cx + s * 24, 60 + by - lift * 0.25, ex, ey, "c");
      for (const t of [0.35, 0.55, 0.75]) {
        const bx = cx + s * 24 + (ex - cx - s * 24) * t;
        const byy = 60 + by - lift * 0.25 + (ey - 60 - by + lift * 0.25) * t;
        k.line(bx, byy, bx + s * 3, byy + 4, "c");
      }
      k.ellipse(ex, ey, 2, 2, GOLD);
    }
  }
}

/** The tail curls up into a question mark beside the body. */
function tail(k: PixelCanvas, cx: number, by: number, sway: number, s: -1 | 1) {
  const x = cx + s * 35;
  k.tube([cx + s * 18, 84 + by], [x + s * 8, 90], [x + s * 6, 80], 3.5, 3, STONE);
  k.tube([x + s * 6, 80], [x + s * 8, 70 + sway], [x, 71 + sway], 3, 2.5, STONE);
  k.tube([x + s * 6, 77], [x + s * 13, 66 + sway], [x + s * 3, 65 + sway], 2.5, 2, STONE);
  k.ellipse(x + s * 2, 89, 3, 3, GOLD);
}

function body(k: PixelCanvas, cx: number, by: number) {
  // haunches, chest, forelegs and paws
  for (const s of [-1, 1]) k.ellipse(cx + s * 19, 76 + by, 12, 13, STONE);
  k.ellipse(cx, 67 + by, 19, 21, STONE);
  for (const s of [-1, 1]) {
    k.tube([cx + s * 12, 62 + by], [cx + s * 17, 76 + by], [cx + s * 16, 87], 7, 6, STONE);
    k.ellipse(cx + s * 16, 88, 10, 5.5, STONE);
    for (const d of [-4, 1, 6]) k.line(cx + s * 16 + d - 1, 89, cx + s * 16 + d - 1, 92, "1");
    k.rect(cx + s * 16 - 8, 82, 16, 3, "G");
    k.rect(cx + s * 16 - 8, 82, 16, 1, "y");
  }
}

/** A sphinx in an amulet, inside a sphinx. */
function amulet(k: PixelCanvas, cx: number, by: number, blaze: boolean) {
  const y = 70 + by;
  for (const s of [-1, 1]) k.tube([cx + s * 17, y - 16], [cx + s * 12, y - 8], [cx + s * 7, y - 4], 2, 2, GOLD);
  k.ellipse(cx, y, 10, 10, GOLD);
  k.ellipse(cx, y, 7, 7, ["5"]);
  k.stamp([
    "...yyy...",
    "..y666y..",
    ".y63336y.",
    ".y6e3e6y.",
    "yy.333.yy",
    "y...y...y",
  ], cx - 4, y - 3);
  if (blaze) k.rect(cx - 1, y + 1, 3, 2, "t");
}

/** The striped headdress, drawn row by row as two flaring lappets and a dome. */
function headdress(k: PixelCanvas, cx: number, by: number) {
  for (let y = 16; y <= 54; y++) {
    const half = y < 28 ? Math.round(9 + Math.sqrt(y - 16) * 3.6) : y < 46 ? 21 + Math.round((y - 28) / 3) : 27 - Math.round((y - 46) * 0.9);
    for (let x = -half; x <= half; x++) {
      const stripe = Math.floor((y + Math.abs(x) * 0.35) / 4) % 2 === 0;
      const shade = x < -half * 0.45 ? 1 : x > half * 0.55 ? -1 : 0;
      const c = stripe ? ["G", "y", "Y"][1 + shade] : ["5", "6", "7"][1 + shade];
      k.px(cx + x, y + by, c);
    }
  }
}

function face(k: PixelCanvas, cx: number, by: number, p: Pose) {
  k.ellipse(cx, 37 + by, 13, 14, ["2", "3", "4"], [-0.3, -0.5]);
  // brow band with a jewel
  k.rect(cx - 14, 24 + by, 29, 4, "G");
  k.rect(cx - 14, 24 + by, 29, 1, "Y");
  k.ellipse(cx, 26 + by, 3, 3, ["e", "t"]);
  for (const s of [-1, 1]) {
    const ex = cx + s * 6;
    if (p.hurt) k.stamp(["o...o", ".o.o.", "..o..", ".o.o.", "o...o"], ex - 2, 32 + by);
    else if (p.blink) k.line(ex - 3, 35 + by, ex + 3, 35 + by, "o");
    else {
      k.rect(ex - 3, 33 + by, 7, 4, "o");
      k.rect(ex - 2, 33 + by, 5, 3, p.blaze ? "t" : "e");
      if (!p.blaze) k.rect(ex, 33 + by, 1, 3, "o");
      k.px(ex + s * 4, 36 + by, "o");
    }
    // one brow raised: it has a follow-up
    k.line(ex - 3, 31 + by - (s > 0 ? 2 : 0), ex + 3, 31 + by - (s > 0 ? 1 : 0), "1");
  }
  k.line(cx, 37 + by, cx - 1, 41 + by, "2");
  k.line(cx - 1, 41 + by, cx + 1, 41 + by, "1");
  if (p.open || p.hurt) {
    k.ellipse(cx, 46 + by, 5, 3.5, ["o"]);
    k.rect(cx - 3, 44 + by, 7, 1, "t");
    k.rect(cx - 1, 47 + by, 3, 2, "R");
  } else {
    k.line(cx - 4, 45 + by, cx + 3, 45 + by, "o");
    k.px(cx + 4, 44 + by, "o");
    k.px(cx + 5, 43 + by, "o");
  }
  // braided beard
  for (let i = 0; i < 4; i++) k.rect(cx - 3 + (i >> 1), 51 + by + i * 3, 7 - (i >> 1) * 2, 3, i % 2 ? "G" : "y");
}

/** The crown: a processor die with pins. */
function die(k: PixelCanvas, cx: number, by: number, blaze: boolean) {
  const y = 5 + by;
  for (const d of [-6, -2, 2, 6]) {
    k.rect(cx + d, y - 3, 2, 3, "y");
    k.rect(cx + d, y + 12, 2, 3, "y");
  }
  for (const d of [1, 5, 9]) {
    k.rect(cx - 11, y + d, 3, 2, "y");
    k.rect(cx + 9, y + d, 3, 2, "y");
  }
  k.rect(cx - 8, y, 18, 12, "6");
  k.rect(cx - 8, y, 18, 2, "7");
  k.rect(cx - 8, y + 10, 18, 2, "5");
  k.stamp([".eee.", "e...e", "...e.", "..e..", ".....", "..e.."], cx - 1, y + 3);
  if (blaze) k.rect(cx + 1, y + 8, 1, 1, "t");
}

function sparks(k: PixelCanvas, at: [number, number][], c: string) {
  for (const [x, y] of at) k.stamp([`..${c}..`, `.${c}t${c}.`, `..${c}..`], x, y);
}

function draw(p: Pose, side: "front" | "back"): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  const front = side === "front";
  if (front) {
    wings(k, cx, by, p.wing ?? 0);
    tail(k, cx, by, p.tail ?? 0, 1);
    body(k, cx, by);
    headdress(k, cx, by);
    face(k, cx, by, p);
    amulet(k, cx, by, !!p.blaze);
  } else {
    body(k, cx, by);
    wings(k, cx, by, p.wing ?? 0);
    headdress(k, cx, by);
    // the headdress gathers into a tail of cloth tied with gold
    k.tube([cx, 50 + by], [cx + 2, 64 + by], [cx, 76 + by], 8, 4, CLOTH);
    for (const y of [56, 64, 72]) k.rect(cx - 5 + (y - 56) / 8, y + by, 11 - (y - 56) / 4, 2, "y");
    tail(k, cx, by, p.tail ?? 0, -1);
  }
  die(k, cx, by, !!p.blaze);
  if (p.blaze) sparks(k, [[10, 8], [80, 12], [26, 2], [66, 1]], "e");
  if (p.hurt) sparks(k, [[10, 18], [80, 10], [72, 40]], "R");
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = (p: Pose) => draw(p, side);
  return {
    name: `Recursphinx (${side})`,
    palette,
    idle: [f({ tail: 0 }), f({ tail: 1, by: 1 }), f({ tail: 2, by: 1, blink: true }), f({ tail: 1 })],
    anims: {
      attack: [f({ wing: 1, by: 2 }), f({ wing: 2, open: true, blaze: true, by: 1 }), f({ wing: 2, open: true, blaze: true, by: -1, tail: 2 })],
      hurt: [f({ bx: 2, by: 2, hurt: true, tail: 2 }), f({ bx: -2, by: 1, hurt: true })],
    },
    fps: { idle: 4, attack: 6, hurt: 6 },
  };
}

export const RECURSPHINX_ART: CreatureArt = lazy({ id: "recursphinx", name: "Recursphinx", boss: true }, { front: () => sheet("front"), back: () => sheet("back") });
