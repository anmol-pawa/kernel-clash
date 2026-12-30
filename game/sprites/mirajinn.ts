import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Mirajinn, the League's Elite of Memory: a teal djinn who rises in smoke out
 * of a RAM stick and will grant you any address you wish for (none of them is
 * quite real). Its turban is a stack of page frames and three loose pages
 * circle it, one of them swapped out to a dashed ghost. On the attack it
 * winds back and flings a page. Original, 96×96.
 */
const palette = {
  o: "#06141c", // outline
  1: "#0c4a56", // djinn skin and smoke, dark → light
  2: "#127c84",
  3: "#22b4a8",
  4: "#8cf0d4",
  p: "#2a1650", // violet sash
  q: "#5a34a0",
  r: "#9a6ae0",
  g: "#8a5a10", // gold
  G: "#d89a22",
  y: "#ffd860",
  Y: "#fff4b8",
  b: "#14502c", // circuit board
  B: "#2a8a48",
  k: "#181820", // chips
  K: "#4a4a5a",
  f: "#f4f0e4", // paper
  F: "#b8b0c8",
  e: "#ff9a2a", // eyes
  R: "#ff5a4a",
  t: "#ffffff",
} as const;

const W = 96;
const SKIN = ["1", "2", "3", "4"];
const SASH = ["p", "q", "r"];
const GOLD = ["g", "G", "y", "Y"];

interface Pose {
  by?: number;
  bx?: number;
  /** throwing arm: 0 open palm, 1 wound back, 2 flung forward */
  cast?: number;
  /** orbit step of the loose pages, 0..3 */
  orbit?: number;
  blink?: boolean;
  hurt?: boolean;
  flash?: boolean;
}

/** The RAM stick the djinn comes out of; it stays put while the body bobs. */
function stick(k: PixelCanvas) {
  k.rect(14, 80, 68, 10, "B");
  k.rect(14, 87, 68, 3, "b");
  for (let x = 18; x < 80; x += 15) {
    k.rect(x, 81, 11, 5, "k");
    k.line(x + 1, 82, x + 9, 82, "K");
  }
  for (let x = 17; x < 80; x += 5) if (x < 45 || x > 50) k.rect(x, 90, 3, 4, "G");
}

function page(k: PixelCanvas, x: number, y: number, ghost = false) {
  if (ghost) {
    for (let i = 0; i < 11; i += 3) {
      k.rect(x + i, y, 2, 1, "F");
      k.rect(x + i, y + 13, 2, 1, "F");
    }
    for (let i = 0; i < 14; i += 3) {
      k.rect(x, y + i, 1, 2, "F");
      k.rect(x + 11, y + i, 1, 2, "F");
    }
    return;
  }
  k.rect(x, y, 12, 14, "f");
  k.rect(x + 9, y, 3, 3, "F");
  for (let i = 4; i <= 10; i += 3) k.line(x + 2, y + i, x + 8, y + i, i === 7 ? "e" : "q");
}

/** Three pages circling the djinn; the far one is swapped out. */
function pages(k: PixelCanvas, p: Pose) {
  const bob = [0, -2, -3, -1][p.orbit ?? 0];
  page(k, 4, 12 + bob);
  page(k, 82, 6 - bob);
  page(k, 80, 58 + bob, true);
}

function torso(k: PixelCanvas, cx: number, by: number) {
  // smoke tail curling up out of the slot
  k.tube([48, 81], [cx - 22, 74 + by], [cx - 2, 66 + by], 3, 9, SKIN);
  k.tube([cx - 2, 66 + by], [cx + 12, 61 + by], [cx, 52 + by], 9, 12, SKIN);
  k.ellipse(cx, 45 + by, 18, 15, SKIN);
  for (const s of [-1, 1]) k.ellipse(cx + s * 15, 37 + by, 8, 8, SKIN);
  // sash with a gold clasp
  k.ellipse(cx, 59 + by, 15, 5, SASH);
  k.ellipse(cx, 59 + by, 4, 4, GOLD);
}

function head(k: PixelCanvas, cx: number, by: number) {
  const hy = 25 + by;
  // pointed ears
  for (const s of [-1, 1]) k.tube([cx + s * 9, hy + 1], [cx + s * 15, hy - 1], [cx + s * 19, hy - 7], 3, 1, SKIN);
  k.ellipse(cx, hy, 11, 11, SKIN);
}

/** The turban: three page frames stacked, gold trim, a gem. */
function turban(k: PixelCanvas, cx: number, by: number, flash: boolean) {
  const y = 16 + by;
  for (const [i, w] of [[0, 28], [1, 22], [2, 14]] as const) {
    const top = y - 5 - i * 5;
    k.rect(cx - w / 2, top, w, 5, i === 1 ? "r" : "q");
    k.rect(cx - w / 2, top + 4, w, 1, "G");
    for (let x = cx - w / 2 + 4; x < cx + w / 2 - 2; x += 6) k.rect(x, top, 1, 4, "p");
  }
  k.ellipse(cx, y - 4, 3.5, 3.5, flash ? ["t"] : GOLD);
  k.tube([cx, y - 15], [cx + 2, y - 19], [cx + 6, y - 17], 1.5, 1, GOLD);
}

function cuff(k: PixelCanvas, x: number, y: number) {
  k.ellipse(x, y, 5.5, 4, GOLD);
}

function front(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = (p.by ?? 0) + 4;
  const cx = 48 + (p.bx ?? 0);
  stick(k);
  pages(k, p);
  torso(k, cx, by);
  head(k, cx, by);
  turban(k, cx, by, !!p.flash);
  // face: brows, lit eyes, a sly grin, a pointed beard
  const hy = 25 + by;
  for (const s of [-1, 1]) {
    const ex = cx + s * 5;
    k.line(ex - 3 * s, hy - 2, ex + 3 * s, hy - 4, "o");
    if (p.hurt) k.stamp(["o.o", ".o.", "o.o"], ex - 1, hy - 1);
    else if (p.blink) k.line(ex - 2, hy + 1, ex + 2, hy + 1, "o");
    else {
      k.rect(ex - 2, hy - 1, 5, 3, "e");
      k.px(ex - 1, hy - 1, "Y");
      k.px(ex, hy, "o");
    }
  }
  k.line(cx - 4, hy + 5, cx + 1, hy + 6, "o");
  k.line(cx + 1, hy + 6, cx + 5, hy + 3, "o");
  k.line(cx - 1, hy + 5, cx + 2, hy + 5, "t");
  k.tube([cx, hy + 9], [cx - 1, hy + 14], [cx + 4, hy + 17], 3, 1, SASH);
  // left arm: hand on hip
  k.tube([cx - 17, 39 + by], [cx - 31, 50 + by], [cx - 15, 58 + by], 5.5, 4, SKIN);
  cuff(k, cx - 18, 56 + by);
  // right arm: offers, winds back or flings a page
  const c = p.cast ?? 0;
  const hand = ([[cx + 30, 40 + by], [cx + 28, 20 + by], [cx - 4, 50 + by]] as [number, number][])[c];
  const elbow = ([[cx + 30, 54 + by], [cx + 36, 36 + by], [cx + 24, 58 + by]] as [number, number][])[c];
  k.tube([cx + 17, 39 + by], elbow, hand, 5.5, 4, SKIN);
  cuff(k, hand[0] + (c === 2 ? 5 : 0), hand[1] + (c === 2 ? 2 : 5));
  k.ellipse(hand[0], hand[1], 5, 5, SKIN);
  if (c === 0) page(k, hand[0] - 5, hand[1] - 19);
  if (c === 1) page(k, hand[0] - 3, hand[1] - 16);
  if (c === 2) {
    page(k, hand[0] - 30, hand[1] - 4);
    for (let i = 0; i < 3; i++) k.line(hand[0] - 15, hand[1] - 2 + i * 5, hand[0] - 6, hand[1] - 2 + i * 5, "t");
  }
  if (p.flash) for (const [x, y] of [[20, 30], [72, 26], [26, 68]]) k.stamp([".t.", "tYt", ".t."], x, y);
  if (p.hurt) for (const [x, y] of [[20, 4], [70, 30]]) k.stamp(["R.R", ".Y.", "R.R"], x, y);
  k.outline("o");
  return k.toGrid();
}

function back(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = (p.by ?? 0) + 4;
  const cx = 48 + (p.bx ?? 0);
  stick(k);
  pages(k, p);
  torso(k, cx, by);
  head(k, cx, by);
  turban(k, cx, by, !!p.flash);
  // spine and a braid down the back
  k.line(cx, 38 + by, cx, 54 + by, "1");
  k.tube([cx, 32 + by], [cx + 6, 42 + by], [cx + 2, 52 + by], 3, 1.5, SASH);
  for (const s of [-1, 1]) {
    k.tube([cx + s * 17, 39 + by], [cx + s * 30, 50 + by], [cx + s * 27, 60 + by], 5.5, 4, SKIN);
    cuff(k, cx + s * 27, 58 + by);
  }
  const c = p.cast ?? 0;
  if (c > 0) page(k, cx + (c === 1 ? 24 : -6), c === 1 ? 24 + by : 2);
  if (p.hurt) for (const [x, y] of [[20, 4], [70, 30]]) k.stamp(["R.R", ".Y.", "R.R"], x, y);
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = side === "front" ? front : back;
  return {
    name: `Mirajinn (${side})`,
    palette,
    // idle: floats over the stick while the pages circle, with a blink
    idle: [f({ orbit: 0 }), f({ by: -1, orbit: 1 }), f({ by: -2, orbit: 2 }), f({ by: -1, orbit: 3, blink: true })],
    anims: {
      attack: [f({ cast: 1, bx: 2, orbit: 1 }), f({ cast: 1, bx: 3, by: -2, orbit: 2, flash: true }), f({ cast: 2, bx: -4, by: 1, orbit: 3, flash: true })],
      hurt: [f({ bx: 5, by: 2, hurt: true, orbit: 2 }), f({ bx: 3, by: 1, hurt: true })],
    },
    fps: { idle: 4, attack: 6, hurt: 6 },
  };
}

export const MIRAJINN_ART: CreatureArt = lazy({ id: "mirajinn", name: "Mirajinn", boss: true }, { front: () => sheet("front"), back: () => sheet("back") });
