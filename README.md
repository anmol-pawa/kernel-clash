# Kernel Clash

A creature-battler that teaches operating systems, from system calls to interview level. Sibling of [Query Clash](https://github.com/anmol-pawa/query-clash).

Play: https://anmol-pawa.github.io/kernel-clash/ (installable, works offline).

| Title | Region map | Battle | Lesson |
| --- | --- | --- | --- |
| ![Title screen](docs/screenshots/title.png) | ![Region map](docs/screenshots/map.png) | ![A question battle](docs/screenshots/battle.png) | ![A lesson with a diagram](docs/screenshots/lesson.png) |

```sh
npm ci
npm run dev          # http://localhost:3000
npm test             # sprite + simulator tests
npm run build:pages  # static PWA in out/ (BASE_PATH=/kernel-clash)
npm run icons        # regenerate the pixel app icons
```

## Adding content

The rule for all of it: a computed answer comes from a simulator in `game/sim/`, and every keyed answer has a test. `npm test` checks the shape of every question (`questionProblems`), so run it early.

**A question kind** (a new way to answer, like `bugspot` or `track`):
1. In `game/engine/question.ts`, add the interface to `Question` and `QuestionKind`, a `Response` variant, and its cases in `grade`, `correctionText` and `questionProblems`.
2. Add its panel to `components/battle/AnswerPanel.tsx` with 44 px targets.
3. Test grading, both right and wrong, and add it to `content/questionSamples.ts` if the sample tests ask for it. Check it in the review, daily and boss screens at iPhone size.

**A simulator:** a pure module in `game/sim/` (no React, no storage, seeded randomness from `lib/rng.ts`), with tests against a hand-worked example. Questions, generators and lesson diagrams import its results instead of typing numbers in. `game/sim/program.ts` is a small one to copy.

**A lesson:** add it to the gym's lesson file (`content/*Lessons.ts`, collected in `content/lessons.ts`), add its id to `content/saveIndex.ts`, and draw its diagram in `components/lesson/Diagrams.tsx` with the id added to `DiagramId`. Only lesson page text turns `backticks` into code; quick checks and battle questions show them as typed.

**A gym:** use `content/isolation*.ts` as the model. Lessons, questions, generators and a `Pool` go in `content/`; register the gym in `content/gyms.ts`, the pool in `content/pools.ts`, the boss questions in `content/gymQuestions.ts` and the lesson ids in `content/saveIndex.ts`. Art goes in `game/sprites/` (boss in `BOSSES`, trainer in `TRAINERS`, scenery in `SCENERY`). Add a row to `docs/COVERAGE.md`.

**A boss:** a 96×96 `CreatureArt` with front and back sheets and idle, attack and hurt frames; `creatureProblems()` in `lib/creature.ts` checks the art bar. Review it at `/dev/sprites`. League fights are data in `content/league.ts` (card, lab and code phases).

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
