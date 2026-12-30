// Performance budget of the static build.
//
//   npm run build:pages && npm run perf              # first-load JS against scripts/perf-budget.json
//   npm run build:pages && npm run perf -- --frames  # also load time and battle frame cost (needs Playwright)
//
// The browser pass uses an iPhone 14 profile with the CPU slowed by RATE (default 4)
// and a "fast 4G" network (9 Mbit/s down, 170 ms round trip). Its numbers depend on
// the machine, so only the byte budget can fail the run.
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadPlaywright, serve } from "./lib/browser.mjs";
import { budgetFor, firstLoad } from "./lib/firstLoad.mjs";

const out = resolve("out");
const base = process.env.BASE_PATH ?? "/kernel-clash";
if (!existsSync(join(out, "index.html"))) {
  console.error("perf: out/ is missing. Run `npm run build:pages` first.");
  process.exit(2);
}

const budgets = JSON.parse(readFileSync(new URL("./perf-budget.json", import.meta.url), "utf8"));
const over = [];
console.log("first-load JS, KB gzipped (budget)");
for (const { route, kb, scripts } of firstLoad(out, base)) {
  const max = budgetFor(route, budgets);
  console.log(`  ${route.padEnd(30)} ${String(kb).padStart(4)} (${max})  ${scripts} files`);
  if (kb > max) over.push(`${route}: ${kb} KB over the ${max} KB budget`);
  if (!scripts) over.push(`${route}: no scripts found, so the page was not measured`);
}

if (process.argv.includes("--frames")) await browserPass();

if (over.length) {
  console.error(`\nperf: ${over.length} route(s) over budget\n${over.join("\n")}`);
  process.exit(1);
}
console.log("\nperf: every route is within its first-load budget");

async function browserPass() {
  const { chromium, devices } = loadPlaywright("perf");
  const rate = Number(process.env.RATE) || 4;
  const server = await serve(out, base, { gzip: true });
  const origin = `http://127.0.0.1:${server.address().port}${base}`;
  const browser = await chromium.launch();

  /** A cold, throttled iPhone page. */
  async function open() {
    const context = await browser.newContext({ ...devices["iPhone 14"], serviceWorkers: "block" });
    const page = await context.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    // time every animation-frame callback; callbacks of one frame share a timestamp
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      window.__frames = new Map();
      window.requestAnimationFrame = (cb) =>
        raf((t) => {
          const start = performance.now();
          try {
            cb(t);
          } finally {
            window.__frames.set(t, (window.__frames.get(t) ?? 0) + performance.now() - start);
          }
        });
      window.__long = [];
      new PerformanceObserver((l) => window.__long.push(...l.getEntries().map((e) => e.duration))).observe({ type: "longtask", buffered: true });
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    let bytes = 0;
    cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 170, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    return { context, page, errors, kb: () => Math.round(bytes / 1024) };
  }

  /** Frame-callback cost over `ms` milliseconds. */
  async function sample(page, ms) {
    await page.evaluate(() => {
      window.__frames.clear();
      window.__long.length = 0;
    });
    await page.waitForTimeout(ms);
    return page.evaluate((ms) => {
      const d = [...window.__frames.values()].sort((a, b) => a - b);
      const at = (q) => +(d[Math.min(d.length - 1, Math.floor(d.length * q))] ?? 0).toFixed(1);
      return { fps: Math.round((d.length * 1000) / ms), medianMs: at(0.5), p95Ms: at(0.95), maxMs: at(1), longTasks: window.__long.length };
    }, ms);
  }

  console.log(`\ncold load, iPhone 14, CPU /${rate}, fast 4G`);
  for (const [route, ready] of [["/", "text=PRESS START"], ["/map/", "canvas"], ["/battle/", "[data-testid=stage] canvas"]]) {
    const { context, page, errors, kb } = await open();
    const start = Date.now();
    await page.goto(origin + route, { waitUntil: "commit" });
    await page.locator(ready).first().waitFor({ timeout: 60000 });
    const ms = Date.now() - start;
    await page.waitForLoadState("networkidle");
    console.log(`  ${route.padEnd(10)} usable after ${ms} ms, ${kb()} KB transferred${errors.length ? `, ERRORS: ${errors.join("; ")}` : ""}`);
    if (route === "/battle/") {
      const answer = page.locator('button:has(span:text-is("A"))');
      await answer.waitFor({ timeout: 60000 });
      await page.waitForTimeout(2000);
      console.log("  battle frames, idle      ", JSON.stringify(await sample(page, 4000)));
      await answer.click();
      console.log("  battle frames, after a move", JSON.stringify(await sample(page, 2500)));
    }
    if (errors.length) over.push(`${route}: ${errors.join("; ")}`);
    await context.close();
  }
  await browser.close();
  server.close();
}
