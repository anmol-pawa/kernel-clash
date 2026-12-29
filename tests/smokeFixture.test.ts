import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GYMS } from "@/content/gyms";
import { gymFlow } from "@/game/world/progress";
import { parseSave } from "@/lib/save";

/** The smoke test plays as this save. If the parser dropped a field, gated screens would go unchecked. */
const raw = readFileSync("tests/fixtures/veteran-save.json", "utf8");

describe("smoke test's late-game save", () => {
  it("survives the game's save parser unchanged", () => {
    expect(parseSave(raw)).toMatchObject(JSON.parse(raw));
  });

  it("has every gym cleared with its boss ready for a rematch", () => {
    const save = parseSave(raw);
    expect(save.starter).not.toBeNull();
    for (const g of GYMS) expect(gymFlow(g, save), g.id).toMatchObject({ state: "cleared", bossReady: true });
  });
});
