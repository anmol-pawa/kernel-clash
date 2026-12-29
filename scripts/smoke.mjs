// Smoke test of the static build: every page in out/, at desktop size and on an
// iPhone 14 profile, with a fresh save and with a late-game save. Fails on
// console errors, uncaught errors, HTTP errors and horizontal overflow.
//
//   npm run build:pages && npm run smoke
//
// Needs Playwright with its Chromium, installed outside the project (see README).
// Options: SMOKE_ONLY=/lab/ (substring filter), SMOKE_JOBS=4, BASE_PATH.
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { extname, join, relative, resolve, sep } from "node:path";

function loadPlaywright() {
  const roots = [process.cwd(), process.env.PW_DIR];
  try {
    roots.push(join(execSync("npm root -g", { encoding: "utf8" }).trim(), ".."));
  } catch {
    /* no global npm root */
  }
  for (const root of roots.filter(Boolean)) {
    try {
      return createRequire(join(resolve(root), "noop.js"))("playwright");
    } catch (e) {
      if (e.code !== "MODULE_NOT_FOUND") throw e;
    }
  }
  console.error("smoke: Playwright not found. Install it with `npm i -g playwright`, or set PW_DIR.");
  process.exit(2);
}

const out = resolve("out");
const base = process.env.BASE_PATH ?? "/kernel-clash";
if (!existsSync(join(out, "index.html"))) {
  console.error("smoke: out/ is missing. Run `npm run build:pages` first.");
  process.exit(2);
}

/** Every exported page, as a route ("/lab/vm/"). The 404 pages are not routes. */
function routes(dir = out) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return routes(p);
    if (f !== "index.html") return [];
    const rel = relative(out, dir).split(sep).join("/");
    const route = rel ? `/${rel}/` : "/";
    return /^\/(404|_not-found)\/$/.test(route) ? [] : [route];
  });
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const rel = url.startsWith(base) ? url.slice(base.length) || "/" : null;
    let file = rel === null ? null : join(out, rel);
    if (file && !file.startsWith(out)) file = null;
    if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!file || !existsSync(file)) {
      res.statusCode = 404;
      return res.end();
    }
    res.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream");
    res.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}

/**
 * A player near the end of the game, so gated screens are also seen unlocked.
 * A unit test checks that the game's save parser keeps every field of it.
 */
const VETERAN = { "kernel-clash-save-v1": readFileSync(new URL("../tests/fixtures/veteran-save.json", import.meta.url), "utf8") };

const { chromium, devices } = loadPlaywright();
const only = process.env.SMOKE_ONLY ?? "";
const jobs = Math.max(1, Number(process.env.SMOKE_JOBS) || 4);
const server = await serve();
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const profiles = { desktop: { viewport: { width: 1280, height: 800 } }, "iPhone 14": devices["iPhone 14"] };
const saves = { fresh: {}, veteran: VETERAN };
const failures = [];
let visited = 0;

async function visit(context, route, label) {
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`uncaught: ${e.message}`));
  page.on("response", (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()}: ${r.url()}`));
  page.on("requestfailed", (r) => {
    // prefetches cancelled by closing the page are not failures
    if (r.failure()?.errorText !== "net::ERR_ABORTED") problems.push(`request failed: ${r.url()}`);
  });
  try {
    await page.goto(origin + base + route, { waitUntil: "networkidle", timeout: 30000 });
    // screens that read the save draw only after hydration, which can lag under load
    const drawn = await page
      .waitForFunction(() => document.body.innerText.trim().length > 0, null, { timeout: 15000 })
      .then(() => true, () => false);
    if (!drawn) problems.push("blank page: no visible text");
    await page.waitForTimeout(600); // first animation frames, so their errors are caught
    const overflow = await page.evaluate(() => {
      const el = document.documentElement;
      return Math.max(el.scrollWidth, document.body.scrollWidth) - el.clientWidth;
    });
    if (overflow > 0) problems.push(`horizontal overflow: ${overflow}px`);
  } catch (e) {
    problems.push(`navigation: ${e.message.split("\n")[0]}`);
  }
  await page.close();
  visited++;
  for (const p of new Set(problems)) failures.push(`${label} ${route} — ${p}`);
}

const list = routes().filter((r) => r.includes(only)).sort();
if (!list.length) {
  console.error(`smoke: no route matches SMOKE_ONLY=${only}`);
  process.exit(2);
}
for (const [device, profile] of Object.entries(profiles)) {
  for (const [save, storage] of Object.entries(saves)) {
    // the service worker is blocked so every page is loaded from the build
    const context = await browser.newContext({ ...profile, serviceWorkers: "block" });
    await context.addInitScript((entries) => {
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    }, storage);
    const queue = [...list];
    await Promise.all(Array.from({ length: jobs }, async () => {
      for (let r = queue.shift(); r; r = queue.shift()) await visit(context, r, `[${device}, ${save}]`);
    }));
    await context.close();
    console.log(`smoke: ${device}, ${save} save: ${list.length} routes visited`);
  }
}

await browser.close();
server.close();
if (failures.length) {
  console.error(`\nsmoke: ${failures.length} problem(s) in ${visited} page loads\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(`smoke: OK, ${visited} page loads with no errors or overflow`);
