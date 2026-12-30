// First-load JS of every exported page: the scripts its HTML asks for, gzipped.
// Scripts fetched later by `import()` are not counted (the perf script's browser
// pass reports what a route really transfers).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { gzipSync } from "node:zlib";

/** Script paths under `_next/` that a modern browser runs (the noModule polyfill is skipped). */
export function scriptsOf(html, base) {
  const out = new Set();
  for (const [, attrs] of html.matchAll(/<script\b([^>]*)>/g)) {
    const src = /\ssrc="([^"]+)"/.exec(attrs)?.[1];
    if (src?.startsWith(`${base}/_next/`) && !/\snomodule\b/i.test(attrs)) out.add(src.slice(base.length + 1));
  }
  return [...out];
}

/** The budget of a route: the longest matching prefix wins, else `default`. "/" means the title screen only. */
export function budgetFor(route, budgets) {
  const prefix = Object.keys(budgets.routes)
    .filter((p) => (p === "/" ? route === "/" : route.startsWith(p)))
    .sort((a, b) => b.length - a.length)[0];
  return prefix ? budgets.routes[prefix] : budgets.default;
}

export function firstLoad(out, base) {
  const sizes = new Map();
  const size = (file) => {
    if (!sizes.has(file)) sizes.set(file, gzipSync(readFileSync(join(out, file)), { level: 9 }).length);
    return sizes.get(file);
  };
  const walk = (dir) =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) return walk(p);
      if (f !== "index.html") return [];
      const rel = relative(out, dir).split(sep).join("/");
      const route = rel ? `/${rel}/` : "/";
      if (/^\/(404|_not-found)\/$/.test(route)) return [];
      const scripts = scriptsOf(readFileSync(p, "utf8"), base);
      return [{ route, scripts: scripts.length, kb: Math.round(scripts.reduce((n, s) => n + size(s), 0) / 1024) }];
    });
  return walk(out).sort((a, b) => a.route.localeCompare(b.route));
}
