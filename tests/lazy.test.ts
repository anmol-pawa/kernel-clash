import { describe, expect, it, vi } from "vitest";
import { CREATURES } from "@/game/sprites";
import { lazy } from "@/lib/lazy";

describe("lazy art", () => {
  it("builds a property on first read, once", () => {
    const make = vi.fn(() => [1]);
    const sheet = lazy({ name: "x" }, { idle: make });
    expect(make).not.toHaveBeenCalled();
    expect(sheet.idle).toBe(sheet.idle);
    expect(make).toHaveBeenCalledTimes(1);
  });

  it("leaves every creature undrawn until a screen reads it", () => {
    for (const c of CREATURES) {
      for (const side of ["front", "back"] as const) expect(Object.getOwnPropertyDescriptor(c, side)?.get, `${c.id} ${side}`).toBeTypeOf("function");
    }
  });
});
