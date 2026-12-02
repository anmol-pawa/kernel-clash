import { describe, expect, it } from "vitest";
import { LINUX_GYM } from "@/content/linuxGym";
import { CREATURES, LINUX_CREATURES } from "@/game/sprites";
import { EPOLLET_ART } from "@/game/sprites/epollet";
import { RINGWYRM_ART } from "@/game/sprites/ringwyrm";
import { creatureProblems } from "@/lib/creature";

describe("gym 10 art (Ringwyrm and Epollet)", () => {
  for (const c of LINUX_CREATURES)
    it(`${c.name} meets the art bar`, () => {
      expect(creatureProblems(c)).toEqual([]);
      expect(c.front.idle[0].join("")).not.toBe(c.back.idle[0].join(""));
      for (const s of [c.front, c.back]) {
        expect(s.anims!.attack[0].join("")).not.toBe(s.idle[0].join(""));
        expect(s.anims!.hurt[0].join("")).not.toBe(s.idle[0].join(""));
      }
    });

  it("the boss is the gym's boss: named to match, flagged, drawn at 96×96", () => {
    expect(RINGWYRM_ART.name).toBe(LINUX_GYM.boss.name);
    expect(RINGWYRM_ART.boss).toBe(true);
    for (const s of [RINGWYRM_ART.front, RINGWYRM_ART.back]) {
      expect(s.idle[0].length).toBe(96);
      expect(s.idle[0][0].length).toBe(96);
    }
  });

  it("the trainer is a 64×64 non-boss", () => {
    expect(EPOLLET_ART.boss).toBeFalsy();
    expect(EPOLLET_ART.front.idle[0].length).toBe(64);
  });

  it("ids are new and unique", () => {
    const ids = [...CREATURES, ...LINUX_CREATURES].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("the boss's lower and upper rings turn (idle frames differ in ring pixels)", () => {
    const [a, b] = RINGWYRM_ART.front.idle;
    expect(a.slice(70).join("")).not.toBe(b.slice(70).join(""));
  });
});
