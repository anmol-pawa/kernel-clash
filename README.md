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

## Smoke test

```sh
npm run build:pages
npm run smoke
```

`scripts/smoke.mjs` serves `out/` and opens every exported page at desktop size and on an iPhone 14 profile, once with a fresh save and once with a late-game save (`tests/fixtures/veteran-save.json`). It fails on console errors, uncaught errors, HTTP errors, blank pages and horizontal overflow. New pages are picked up from the build, so there is no route list to maintain.

It needs Playwright and its Chromium, which are not project dependencies: `npm i -g playwright && npx playwright install chromium`, or point `PW_DIR` at a `node_modules` that has it. `SMOKE_ONLY=/lab/` limits it to matching routes, `SMOKE_JOBS` sets how many pages load at once.

Page loads are all it checks: it does not play battles or labs.
