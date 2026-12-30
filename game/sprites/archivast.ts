import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Archivast, the League's Elite of Storage: a mammoth who forgets nothing. Its
 * ears are two disk platters with a read arm on each, a shaggy fringe of tape
 * hangs from its brow, and its trunk holds the journal, sealed once an entry is
 * committed. On the attack it rears the journal up and slams it down.
 * Original, 96×96.
 */
const palette = {
  o: "#0c0a14", // outline
  1: "#262a4e", // hide, dark → light
  2: "#404a7c",
  3: "#6674aa",
  4: "#9aacd4",
  s: "#4a5468", // platter
  S: "#7e8ca0",
  w: "#b8c6d4",
  W: "#eef6fa",
  i: "#f08ac0", // platter sheen
  I: "#7ae0e0",
  h: "#4a2414", // tape fringe and book
  H: "#8a3a22",
  j: "#c4603a",
  b: "#c8a86a", // ivory
  B: "#f6e8c0",
  g: "#c88a18", // gold
  y: "#ffd44a",
  R: "#e8363a", // commit seal
  e: "#ffe27a",
  t: "#ffffff",
} as const;

const W = 96;
const HIDE = ["1", "2", "3", "4"];
const DISC = ["s", "S", "w", "W"];
const BOOK = ["h", "H", "j"];
const IVORY = ["b", "B"];

interface Pose {
  by?: number;
  bx?: number;
  /** 0 book held low, 1 reared high, 2 slammed down */
  slam?: number;
  /** ear flap, 0..1 */
  flap?: number;
  /** where the platter sheen is, 0..3 */
  spin?: number;
  blink?: boolean;
  hurt?: boolean;
  sealed?: boolean;
}

/** A platter ear: rings, a sheen that turns, a hub and a read arm. */
function platter(k: PixelCanvas, cx: number, cy: number, s: -1 | 1, spin: number) {
  k.ellipse(cx, cy, 17, 19, DISC);
  for (const r of [13, 9]) for (let a = 0; a < 72; a++) k.px(cx + Math.cos((a * Math.PI) / 36) * r, cy + Math.sin((a * Math.PI) / 36) * (r + 2), "S");
  const a = (spin * Math.PI) / 4 - 2.4;
  for (let r = 7; r < 16; r++) {
    k.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, "i");
    k.px(cx + Math.cos(a + 0.25) * r, cy + Math.sin(a + 0.25) * r, "I");
    k.px(cx - Math.cos(a) * r, cy - Math.sin(a) * r, "t");
  }
  k.ellipse(cx, cy, 4.5, 4.5, ["s", "S"]);
  k.ellipse(cx, cy, 1.5, 1.5, ["o"]);
  // actuator arm coming in from the outer rim
  k.tube([cx + s * 13, cy + 17], [cx + s * 13, cy + 8], [cx + s * 7, cy + 7], 2.5, 1.5, ["g", "y"]);
  k.rect(cx + s * 7 - 1, cy + 6, 3, 3, "R");
}

function legs(k: PixelCanvas, cx: number) {
  for (const s of [-1, 1]) {
    k.rect(cx + s * 19 - 9, 70, 18, 21, "2");
    k.rect(cx + s * 19 - 9, 70, 4, 21, "3");
    k.rect(cx + s * 19 + 5, 70, 4, 21, "1");
    for (const d of [-7, -1, 5]) k.ellipse(cx + s * 19 + d + 1, 90, 2.5, 2.5, IVORY);
  }
}

function book(k: PixelCanvas, x: number, y: number, sealed: boolean) {
  k.rect(x - 14, y - 9, 29, 19, "H");
  k.rect(x - 14, y - 9, 29, 2, "j");
  k.rect(x - 14, y + 8, 29, 2, "h");
  k.rect(x - 11, y - 7, 23, 14, "B");
  k.rect(x, y - 9, 2, 19, "h");
  for (let i = -4; i <= 4; i += 4) {
    k.line(x - 9, y + i, x - 3, y + i, "s");
    if (i < 4) k.line(x + 4, y + i, x + 10, y + i, "s");
  }
  // the commit seal
  k.ellipse(x + 8, y + 4, 4, 4, sealed ? ["R"] : ["b"]);
  if (sealed) k.stamp(["..t", "t.t", ".t."], x + 7, y + 3);
}

function front(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  const st = p.slam ?? 0;
  const fl = p.flap ?? 0;
  legs(k, 48);
  k.ellipse(cx, 58 + by, 27, 22, HIDE);
  for (const s of [-1, 1] as const) platter(k, cx + s * (28 + fl), 36 + by - fl, s, p.spin ?? 0);
  k.ellipse(cx, 36 + by, 21, 22, HIDE);
  // domed crown and a fringe of magnetic tape
  k.ellipse(cx, 19 + by, 13, 9, HIDE);
  for (let i = -5; i <= 5; i++) {
    const x = cx + i * 3;
    const len = 7 + ((i + 5) % 3) * 2 - Math.abs(i) * 0.4;
    k.tube([x, 16 + by], [x + i * 0.6, 21 + by], [x + i, 17 + by + len], 2, 1, BOOK);
  }
  const ey = 36 + by;
  for (const s of [-1, 1]) {
    const ex = cx + s * 10;
    if (p.hurt) k.stamp(["o...o", ".o.o.", "..o..", ".o.o.", "o...o"], ex - 2, ey - 2);
    else if (p.blink) k.line(ex - 3, ey + 1, ex + 3, ey + 1, "o");
    else {
      k.rect(ex - 2, ey - 1, 5, 5, "o");
      k.rect(ex - 1, ey, 3, 3, "e");
      k.px(ex, ey + 1, "o");
      k.px(ex - 1, ey, "t");
    }
    k.line(ex - 4 * s, ey - 3, ex + 4 * s, ey - 5, "1");
    // tusks curve out and up
    k.tube([cx + s * 10, 47 + by], [cx + s * 20, 68 + by], [cx + s * 30, 52 + by], 4.5, 1, IVORY);
  }
  // trunk and the journal it holds
  const [tx, ty] = ([[cx, 72 + by], [cx + 22, 16 + by], [cx, 81]] as [number, number][])[st];
  const mid: [number, number] = st === 1 ? [cx + 30, 56 + by] : [cx - 9, 62 + by];
  k.tube([cx, st === 1 ? 48 + by : 41 + by], mid, [tx, ty], 7, 4, HIDE);
  for (let i = 0; i < 3; i++) k.line(cx - 5, 46 + by + i * 4, cx + 1, 47 + by + i * 4, "1");
  book(k, tx, ty, !!p.sealed);
  if (st === 2) for (const x of [14, 22, 74, 82]) k.stamp(["..t..", ".tyt.", "tyyyt"], x - 2, 89);
  if (p.hurt) for (const [x, y] of [[20, 4], [72, 8], [48, 1]]) k.stamp(["R.R", ".e.", "R.R"], x, y);
  k.outline("o");
  return k.toGrid();
}

function back(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 48 + (p.bx ?? 0);
  const st = p.slam ?? 0;
  const fl = p.flap ?? 0;
  legs(k, 48);
  for (const s of [-1, 1] as const) platter(k, cx + s * (28 + fl), 34 + by - fl, s, p.spin ?? 0);
  k.ellipse(cx, 31 + by, 18, 19, HIDE);
  k.ellipse(cx, 58 + by, 30, 24, HIDE);
  // a row of stacked disks down the spine
  for (let i = 0; i < 4; i++) k.ellipse(cx, 37 + by + i * 8, 9 - i, 3, DISC);
  // tail with a tape tassel
  k.tube([cx, 68 + by], [cx + 9, 76 + by], [cx + 5, 84 + by], 3, 1.5, HIDE);
  for (const d of [-2, 0, 2]) k.line(cx + 5 + d, 83 + by, cx + 5 + d * 2, 89 + by, "H");
  if (st > 0) book(k, cx + (st === 1 ? 22 : 0), (st === 1 ? 16 : 11) + by, !!p.sealed);
  if (p.hurt) for (const [x, y] of [[20, 4], [72, 8], [48, 1]]) k.stamp(["R.R", ".e.", "R.R"], x, y);
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = side === "front" ? front : back;
  return {
    name: `Archivast (${side})`,
    palette,
    // idle: slow breathing, the platter sheen turning, one blink
    idle: [f({ spin: 0 }), f({ spin: 1, by: 1 }), f({ spin: 2, by: 1, flap: 1 }), f({ spin: 3, blink: true })],
    anims: {
      attack: [f({ slam: 1, by: -1, bx: 1, spin: 1 }), f({ slam: 1, by: -2, bx: 2, flap: 1, spin: 2, sealed: true }), f({ slam: 2, by: 3, spin: 3, sealed: true })],
      hurt: [f({ bx: 3, by: 2, hurt: true, flap: 1 }), f({ bx: 1, by: 1, hurt: true })],
    },
    fps: { idle: 4, attack: 6, hurt: 6 },
  };
}

export const ARCHIVAST_ART: CreatureArt = lazy({ id: "archivast", name: "Archivast", boss: true }, { front: () => sheet("front"), back: () => sheet("back") });
