import { describe, expect, it } from "vitest";
import { ELITES } from "@/content/league";
import { ELITE_ART, ELITE_CREATURES } from "@/game/sprites";
import { ARCHIVAST_ART } from "@/game/sprites/archivast";
import { MIRAJINN_ART } from "@/game/sprites/mirajinn";
import { PREEMPTOR_ART } from "@/game/sprites/preemptor";
import { TWINLATCH_ART } from "@/game/sprites/twinlatch";
import { creatureProblems } from "@/lib/creature";

describe("League elite art", () => {
  it.each([PREEMPTOR_ART, MIRAJINN_ART, TWINLATCH_ART, ARCHIVAST_ART])("$name meets the art bar as a 96×96 boss", (art) => {
    expect(creatureProblems(art)).toEqual([]);
    expect(art.boss).toBe(true);
    for (const s of [art.front, art.back]) {
      expect(s.idle[0].length).toBe(96);
      expect(s.idle[0][0].length).toBe(96);
      expect(s.anims!.attack[0].join("")).not.toBe(s.idle[0].join(""));
      expect(s.anims!.attack[0].join("")).not.toBe(s.anims!.attack[2].join(""));
      expect(s.anims!.hurt[0].join("")).not.toBe(s.idle[0].join(""));
    }
  });
  it("the sprite is listed and ELITE_ART only names real elites", () => {
    expect(ELITE_CREATURES.map((c) => c.id)).toContain("preemptor");
    for (const id of Object.keys(ELITE_ART)) expect(ELITES.map((e) => e.id)).toContain(id);
    expect(ELITE_ART.scheduler).toBe(PREEMPTOR_ART);
    expect(ELITE_ART.memory).toBe(MIRAJINN_ART);
    expect(ELITE_ART.concurrency).toBe(TWINLATCH_ART);
    expect(ELITE_ART.storage).toBe(ARCHIVAST_ART);
  });
});
