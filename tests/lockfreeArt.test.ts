import { describe, expect, it } from "vitest";
import { CREATURES, LOCKFREE_CREATURES } from "@/game/sprites";
import { CASBEE_ART } from "@/game/sprites/casbee";
import { FENCEMANTIS_ART } from "@/game/sprites/fencemantis";
import { creatureProblems } from "@/lib/creature";

describe("gym 11 art (Fencemantis and Casbee)", () => {
  for (const c of LOCKFREE_CREATURES)
    it(`${c.name} meets the art bar`, () => {
      expect(creatureProblems(c)).toEqual([]);
      expect(c.front.idle[0].join("")).not.toBe(c.back.idle[0].join(""));
      for (const s of [c.front, c.back]) {
        expect(s.anims!.attack[0].join("")).not.toBe(s.idle[0].join(""));
        expect(s.anims!.hurt[0].join("")).not.toBe(s.idle[0].join(""));
      }
    });

  it("the boss is flagged and drawn at 96×96, the trainer is a 64×64 non-boss", () => {
    expect(FENCEMANTIS_ART.boss).toBe(true);
    for (const s of [FENCEMANTIS_ART.front, FENCEMANTIS_ART.back]) {
      expect(s.idle[0].length).toBe(96);
      expect(s.idle[0][0].length).toBe(96);
    }
    expect(CASBEE_ART.boss).toBeFalsy();
    expect(CASBEE_ART.front.idle[0].length).toBe(64);
  });

  it("ids are unique and registered in CREATURES", () => {
    const ids = CREATURES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of LOCKFREE_CREATURES) expect(ids).toContain(c.id);
  });

  it("the boss's blades move in the attack (frames differ)", () => {
    const a = FENCEMANTIS_ART.front.anims!.attack;
    expect(a[0].join("")).not.toBe(a[2].join(""));
  });
});
