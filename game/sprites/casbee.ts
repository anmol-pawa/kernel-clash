import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Casbee, the memory-model gym's trainer creature: a round violet-and-gold
 * bee that retries. Its abdomen is banded like cache lines, its wings blur
 * as it hovers, and when it stings it only lands if the target still looks
 * the way it remembered (a compare-and-swap); otherwise it bounces off and
 * tries again. Hurt, it spins with X eyes. Original design, 64×64.
 */
const palette = {
  o: "#1a0a2c", // outline
  1: "#3a1a6a", // violet ramp, dark → light
  2: "#6a38b0",
  3: "#9a64e0",
  4: "#d2b0fa",
  g: "#b8780a", // gold stripes
  G: "#ffc83a",
  H: "#fff2b0",
  w: "#2a5a78", // wing membrane
  W: "#58a0c0",
  V: "#c0ecf8",
  e: "#0a0a10",
  t: "#ffffff",
  m: "#5a1428",
} as const;

const W = 64;
const BODY = ["1", "2", "3", "4"];
const GOLD = ["g", "G", "H"];

interface Pose {
  by?: number;
  bx?: number;
  /** wing beat 0..1 */
  beat?: number;
  /** stinger thrust 0..1 */
  sting?: number;
  blink?: boolean;
  hurt?: boolean;
  sparks?: boolean;
}

function wing(k: PixelCanvas, x: number, y: number, s: number, beat: number) {
  const lift = beat * 8;
  k.ellipse(x + s * 9, y - 4 - lift, 9, 5 + beat * 3, ["w", "W", "V"]);
  k.ellipse(x + s * 6, y + 4 - lift * 0.4, 7, 4, ["w", "W", "V"]);
}

function front(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 32 + (p.bx ?? 0);
  const st = p.sting ?? 0;
  for (const s of [-1, 1]) wing(k, cx + s * 6, 24 + by, s, p.beat ?? 0);
  // striped abdomen below the head, stinger pointing at the viewer's lower right
  k.ellipse(cx, 42 + by, 13, 12, BODY);
  for (let i = 0; i < 3; i++) k.ellipse(cx, 37 + i * 6 + by, 12.5 - i * 0.5, 2.2, GOLD);
  k.tube([cx + 2, 50 + by], [cx + 8 + st * 8, 54 + by + st * 4], [cx + 10 + st * 16, 58 + by + st * 6], 3, 0.8, ["m", "g", "G"]);
  // legs
  for (const s of [-1, 1]) k.tube([cx + s * 6, 50 + by], [cx + s * 10, 56], [cx + s * 9, 60], 2, 1.2, BODY);
  // head with antennae and big eyes
  const hy = 22 + by;
  k.line(cx - 4, hy - 9, cx - 9, hy - 17, "3");
  k.line(cx + 4, hy - 9, cx + 9, hy - 17, "3");
  k.ellipse(cx - 9, hy - 18, 2, 2, ["g", "G", "H"]);
  k.ellipse(cx + 9, hy - 18, 2, 2, ["g", "G", "H"]);
  k.ellipse(cx, hy, 13, 11, BODY);
  for (const s of [-1, 1]) {
    const ex = cx + s * 6;
    k.ellipse(ex, hy, 5, 5.5, ["t"]);
    if (p.hurt) k.stamp(["e.e", ".e.", "e.e"], Math.round(ex) - 1, hy - 1);
    else if (p.blink) k.line(ex - 3, hy, ex + 3, hy, "e");
    else {
      k.ellipse(ex + s * 0.5, hy + 0.5, 3, 3.5, ["e"]);
      k.px(ex - 1, hy - 1, "t");
    }
  }
  k.line(cx - 2, hy + 7, cx + 2, hy + 7, "e");
  if (p.sparks) for (const [x, y] of [[46, 52], [52, 48], [50, 58]]) k.stamp([".H.", "HGH", ".H."], x, y);
  k.outline("o");
  return k.toGrid();
}

function back(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 32 + (p.bx ?? 0);
  k.ellipse(cx, 44 + by, 14, 14, BODY);
  for (let i = 0; i < 3; i++) k.ellipse(cx, 40 + i * 6 + by, 13.5 - i * 0.5, 2.2, GOLD);
  k.stamp([".m.", "mmm"], cx - 1, 57 + by); // stinger tip
  for (const s of [-1, 1]) {
    wing(k, cx + s * 6, 34 + by, s, p.beat ?? 0);
    k.tube([cx + s * 7, 52 + by], [cx + s * 11, 57], [cx + s * 10, 61], 2, 1.2, BODY);
  }
  const hy = 22 + by;
  k.ellipse(cx, hy, 12, 10, BODY);
  k.line(cx - 4, hy - 8, cx - 9, hy - 16, "3");
  k.line(cx + 4, hy - 8, cx + 9, hy - 16, "3");
  for (const s of [-1, 1]) k.ellipse(cx + s * 11, hy, 2.5, 4, p.hurt ? ["1"] : ["t"]);
  if (p.sparks) for (const [x, y] of [[6, 14], [54, 20]]) k.stamp([".H.", "HGH", ".H."], x, y);
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = side === "front" ? front : back;
  return {
    name: `Casbee (${side})`,
    palette,
    // idle: hovering bob with the wings beating and a blink
    idle: [f({ beat: 0 }), f({ beat: 1, by: -1 }), f({ beat: 0, by: -2 }), f({ beat: 1, by: -1, blink: true })],
    anims: {
      attack: [f({ beat: 1, by: -3, sting: 0 }), f({ beat: 0, bx: 1, sting: 0.6 }), f({ beat: 1, bx: 3, by: 2, sting: 1, sparks: true })],
      hurt: [f({ bx: -4, by: 2, hurt: true, beat: 1 }), f({ bx: -2, by: 1, hurt: true })],
    },
    fps: { idle: 6, attack: 6, hurt: 6 },
  };
}

export const CASBEE_ART: CreatureArt = lazy({ id: "casbee", name: "Casbee" }, { front: () => sheet("front"), back: () => sheet("back") });
