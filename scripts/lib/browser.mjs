// Shared by the smoke and perf scripts: find Playwright outside the project and
// serve the static export the way GitHub Pages does.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { extname, join, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

export function loadPlaywright(script) {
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
  console.error(`${script}: Playwright not found. Install it with \`npm i -g playwright\`, or set PW_DIR.`);
  process.exit(2);
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

/** Serve `out` under `base`; with `gzip`, compress text the way the real host does. */
export function serve(out, base, { gzip = false } = {}) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const rel = url.startsWith(base) ? url.slice(base.length) || "/" : null;
    let file = rel === null ? null : join(out, rel);
    if (file && file !== out && !file.startsWith(out + sep)) file = null;
    if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!file || !existsSync(file)) {
      res.statusCode = 404;
      return res.end();
    }
    const type = TYPES[extname(file)] ?? "application/octet-stream";
    res.setHeader("content-type", type);
    let body = readFileSync(file);
    if (gzip && /text|javascript|json/.test(type)) {
      res.setHeader("content-encoding", "gzip");
      body = gzipSync(body);
    }
    res.end(body);
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}
