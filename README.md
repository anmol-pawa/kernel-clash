# Kernel Clash

A creature-battler that teaches operating systems, from system calls to interview level. Sibling of [Query Clash](https://github.com/anmol-pawa/query-clash).

Play: https://anmol-pawa.github.io/kernel-clash/ (installable, works offline).

```sh
npm ci
npm run dev          # http://localhost:3000
npm test             # sprite + simulator tests
npm run build:pages  # static PWA in out/ (BASE_PATH=/kernel-clash)
npm run icons        # regenerate the pixel app icons
```

## Performance budget

```sh
npm run build:pages
npm run perf               # first-load JS per route against scripts/perf-budget.json
npm run perf -- --frames   # also cold load and battle frame cost on a throttled iPhone 14 profile
```

Only the byte budget fails the run; timings depend on the machine. Two habits keep it small: code that the save needs imports ids from `content/saveIndex.ts`, not the lesson or chain catalogs, and pixel art is drawn on first use (`lib/lazy.ts`).

## Saves

Progress lives in the browser's local storage. The trainer card (Kerneldex → TRAINER CARD) can export it, with the lab solves, to a file or as text, and load it back; the last import can be undone. Sound settings are not included. When you add a save field, give it a default in `parseSave` and add a step to `tests/fixtures/old-saves.json` (a test fails until you do).

## Smoke test

```sh
npm run build:pages
npm run smoke
```

`scripts/smoke.mjs` serves `out/` and opens every exported page at desktop size and on an iPhone 14 profile, once with a fresh save and once with a late-game save (`tests/fixtures/veteran-save.json`). It fails on console errors, uncaught errors, HTTP errors, blank pages and horizontal overflow. New pages are picked up from the build, so there is no route list to maintain.

It needs Playwright and its Chromium, which are not project dependencies: `npm i -g playwright && npx playwright install chromium`, or point `PW_DIR` at a `node_modules` that has it. `SMOKE_ONLY=/lab/` limits it to matching routes, `SMOKE_JOBS` sets how many pages load at once.

Page loads are all it checks: it does not play battles or labs.
