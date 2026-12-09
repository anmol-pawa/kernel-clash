import { describe, expect, it } from "vitest";
import { CREATURES, ISOLATION_CREATURES } from "@/game/sprites";
import { CAPFOX_ART } from "@/game/sprites/capfox";
import { SANDWRAITH_ART } from "@/game/sprites/sandwraith";
import { creatureProblems } from "@/lib/creature";

describe("gym 12 art (Sandwraith and Capfox)", () => {
  for (const c of ISOLATION_CREATURES)
    it(`${c.name} meets the art bar`, () => {
      expect(creatureProblems(c)).toEqual([]);
      expect(c.front.idle[0].join("")).not.toBe(c.back.idle[0].join(""));
      for (const s of [c.front, c.back]) {
        expect(s.anims!.attack[0].join("")).not.toBe(s.idle[0].join(""));
        expect(s.anims!.hurt[0].join("")).not.toBe(s.idle[0].join(""));
      }
    });

  it("the boss is flagged and 96×96, the trainer is a 64×64 non-boss", () => {
    expect(SANDWRAITH_ART.boss).toBe(true);
    for (const s of [SANDWRAITH_ART.front, SANDWRAITH_ART.back]) {
      expect(s.idle[0].length).toBe(96);
      expect(s.idle[0][0].length).toBe(96);
    }
    expect(CAPFOX_ART.boss).toBeFalsy();
    expect(CAPFOX_ART.front.idle[0].length).toBe(64);
  });

  it("ids are unique against every registered creature", () => {
    const ids = CREATURES.map((c) => c.id);
    for (const c of ISOLATION_CREATURES) expect(ids).not.toContain(c.id);
    expect(new Set(ISOLATION_CREATURES.map((c) => c.id)).size).toBe(2);
  });

  it("the key moves in the attack (frames differ)", () => {
    const a = SANDWRAITH_ART.front.anims!.attack;
    expect(a[0].join("")).not.toBe(a[2].join(""));
  });
});
