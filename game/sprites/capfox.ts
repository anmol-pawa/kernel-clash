import type { CreatureArt } from "@/lib/creature";
import { PixelCanvas, type Grid, type SpriteSheet } from "@/lib/pixel";
import { lazy } from "@/lib/lazy";

/**
 * Capfox, the isolation gym's trainer creature: a small teal fox that only
 * carries the few powers it was granted. A little shield badge on its chest
 * shows its capability set; its tail ends in a padlock gem. On the attack it
 * lunges and the shield flares. Hurt, it flattens its ears and shows X eyes.
 * Original design, 64×64.
 */
const palette = {
  o: "#06201e", // outline
  1: "#0e3a3a", // fur ramp, dark → light
  2: "#1f7068",
  3: "#3ab0a0",
  4: "#9ff0dc",
  c: "#e8f6f0", // cream muzzle and tail tip
  C: "#ffffff",
  s: "#7a8aa8", // shield steel
  S: "#b8c8e0",
  T: "#f0f6ff",
  r: "#a02a1e", // lock gem
  R: "#ff5a4a",
  Y: "#ffd0b0",
  e: "#0a0a10",
  t: "#ffffff",
} as const;

const W = 64;
const FUR = ["1", "2", "3", "4"];

interface Pose {
  by?: number;
  bx?: number;
  /** tail swish -1..1 */
  tail?: number;
  /** lunge 0..1 */
  lunge?: number;
  blink?: boolean;
  hurt?: boolean;
  flare?: boolean;
}

function tail(k: PixelCanvas, cx: number, by: number, sw: number, front: boolean) {
  const x = Math.min(cx + (front ? 14 : 13), 42);
  k.tube([x - 4, 46 + by], [x + 8 + sw * 4, 40 + by], [x + 8 + sw * 6, 24 + by - sw * 2], 5, 4, FUR);
  k.ellipse(x + 8 + sw * 6, 22 + by - sw * 2, 5, 5, ["r", "R", "Y"]); // padlock gem at the tip
}

function front(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 30 + (p.bx ?? 0) + (p.lunge ?? 0) * 4;
  tail(k, cx, by, p.tail ?? 0, true);
  for (const s of [-1, 1]) k.tube([cx + s * 8, 52 + by], [cx + s * 10, 57], [cx + s * 10, 61], 3, 2, FUR);
  k.ellipse(cx, 46 + by, 12, 11, FUR);
  k.ellipse(cx, 50 + by, 6, 6, ["c"]);
  // capability shield on the chest
  k.stamp(["sSSSs", "SsTsS", "SsTsS", ".SsS.", "..S.."], cx - 2, 42 + by);
  if (p.flare) for (const [x, y] of [[cx - 10, 40], [cx + 10, 42], [cx, 36]]) k.stamp([".t.", "ttt", ".t."], x - 1, y + by);
  // head: pointed ears, muzzle
  const hy = 26 + by + (p.hurt ? 2 : 0);
  const ear = p.hurt ? 2 : 0;
  for (const s of [-1, 1]) {
    k.tube([cx + s * 8, hy - 6], [cx + s * 11, hy - 12 + ear], [cx + s * 12 - s * ear * 2, hy - 18 + ear * 3], 4, 0.8, FUR);
    k.line(cx + s * 10, hy - 11 + ear, cx + s * 11, hy - 15 + ear * 2, "4");
  }
  k.ellipse(cx, hy, 14, 11, FUR);
  k.ellipse(cx, hy + 5, 8, 5, ["c"]);
  k.px(cx, hy + 3, "e");
  k.px(cx - 1, hy + 3, "e");
  k.px(cx + 1, hy + 3, "e");
  for (const s of [-1, 1]) {
    const ex = cx + s * 7;
    k.ellipse(ex, hy - 1, 3.5, 4, ["t"]);
    if (p.hurt) k.stamp(["e.e", ".e.", "e.e"], ex - 1, hy - 2);
    else if (p.blink) k.line(ex - 2, hy - 1, ex + 2, hy - 1, "e");
    else {
      k.ellipse(ex, hy - 0.5, 2, 2.5, ["e"]);
      k.px(ex - 1, hy - 2, "t");
    }
  }
  k.outline("o");
  return k.toGrid();
}

function back(p: Pose): Grid {
  const k = new PixelCanvas(W, W);
  const by = p.by ?? 0;
  const cx = 30 + (p.bx ?? 0);
  tail(k, cx - 2, by, p.tail ?? 0, false);
  for (const s of [-1, 1]) k.tube([cx + s * 8, 54 + by], [cx + s * 10, 58], [cx + s * 10, 61], 3, 2, FUR);
  k.ellipse(cx, 46 + by, 13, 13, FUR);
  k.rect(cx - 1, 38 + by, 3, 14, "1"); // spine stripe
  const hy = 25 + by + (p.hurt ? 2 : 0);
  for (const s of [-1, 1]) {
    k.tube([cx + s * 8, hy - 6], [cx + s * 11, hy - 12], [cx + s * 12, hy - 18], 4, 0.8, FUR);
    k.line(cx + s * 10, hy - 11, cx + s * 11, hy - 15, "2");
  }
  k.ellipse(cx, hy, 14, 11, FUR);
  if (p.flare) for (const [x, y] of [[8, 20], [52, 24]]) k.stamp([".t.", "ttt", ".t."], x, y);
  k.outline("o");
  return k.toGrid();
}

function sheet(side: "front" | "back"): SpriteSheet {
  const f = side === "front" ? front : back;
  return {
    name: `Capfox (${side})`,
    palette,
    // idle: tail swish, small bob, blink
    idle: [f({ tail: -1 }), f({ tail: 0, by: -1 }), f({ tail: 1, by: -2 }), f({ tail: 0, by: -1, blink: true })],
    anims: {
      attack: [f({ tail: 1, by: 2, lunge: 0 }), f({ tail: -1, lunge: 0.6, flare: true }), f({ tail: 1, lunge: 1, by: -1, flare: true })],
      hurt: [f({ bx: -4, by: 2, hurt: true, tail: 1 }), f({ bx: -2, by: 1, hurt: true })],
    },
    fps: { idle: 5, attack: 6, hurt: 6 },
  };
}

export const CAPFOX_ART: CreatureArt = lazy({ id: "capfox", name: "Capfox" }, { front: () => sheet("front"), back: () => sheet("back") });
