import { describe, expect, it } from "vitest";
import budgets from "@/scripts/perf-budget.json";
import { budgetFor, scriptsOf } from "@/scripts/lib/firstLoad.mjs";

describe("first-load budget", () => {
  it("counts each script a modern browser runs, once", () => {
    const html = [
      '<script src="/kernel-clash/_next/static/chunks/a.js" async=""></script>',
      '<script src="/kernel-clash/_next/static/chunks/a.js" async=""></script>',
      '<script src="/kernel-clash/_next/static/chunks/old.js" noModule=""></script>',
      '<script id="x">self.__next_f=[]</script>',
      '<script async src="/kernel-clash/_next/static/chunks/b.js"></script>',
    ].join("");
    expect(scriptsOf(html, "/kernel-clash")).toEqual(["_next/static/chunks/a.js", "_next/static/chunks/b.js"]);
  });

  it("uses the longest matching route, and '/' only for the title screen", () => {
    const b = { default: 9, routes: { "/": 1, "/league/": 2, "/league/champion/": 3 } };
    expect(budgetFor("/", b)).toBe(1);
    expect(budgetFor("/league/hall/", b)).toBe(2);
    expect(budgetFor("/league/champion/", b)).toBe(3);
    expect(budgetFor("/new-screen/", b)).toBe(9);
  });

  it("keeps the title screen under the lightest battle route", () => {
    expect(budgetFor("/", budgets)).toBeLessThan(budgetFor("/battle/", budgets));
  });
});
