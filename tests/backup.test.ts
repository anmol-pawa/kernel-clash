import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { canUndoImport, makeBackup, parseBackup, restoreBackup, undoImport, UNDO_KEY, type Backup } from "@/lib/backup";
import { LABS_DONE } from "@/lib/labs";
import { DEFAULT_SAVE, getSave, parseSave, updateSave, type SaveData } from "@/lib/save";

/** One save per shape the game has ever written, oldest first (from the history of lib/save.ts). */
const OLD: { shape: string; save: Record<string, unknown> }[] = JSON.parse(readFileSync("tests/fixtures/old-saves.json", "utf8"));
const NOW = new Date("2026-12-30T10:00:00Z");

const store = new Map<string, string>();
let failWrites = false;
vi.stubGlobal("window", {});
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (failWrites) throw new Error("QuotaExceededError");
    store.set(k, v);
  },
  removeItem: (k: string) => store.delete(k),
});

const read = (k: string) => store.get(k) ?? null;
const parsed = (text: string): Backup => {
  const r = parseBackup(text);
  if (!r.ok) throw new Error(r.error);
  return r.backup;
};

beforeEach(() => {
  failWrites = false;
  updateSave(() => ({ ...DEFAULT_SAVE }));
  store.clear();
});

describe("migrating older saves", () => {
  it("has a fixture for every field of today's save", () => {
    expect(Object.keys(OLD.at(-1)!.save).sort()).toEqual(Object.keys(DEFAULT_SAVE).sort());
    expect(OLD).toHaveLength(15);
  });

  it.each(OLD)("keeps everything in a save from the $shape era and fills in the rest", ({ save }) => {
    const s = parseSave(JSON.stringify(save));
    expect(s).toEqual({ ...DEFAULT_SAVE, ...save });
  });

  it.each(OLD)("imports a backup holding a $shape save", ({ save }) => {
    const text = JSON.stringify({ app: "kernel-clash", format: 1, save });
    expect(parsed(text).save).toEqual({ ...DEFAULT_SAVE, ...save });
  });
});

describe("backup round trip", () => {
  const full = () => parseSave(JSON.stringify(OLD.at(-1)!.save));

  it("carries the save and the lab solves", () => {
    store.set(LABS_DONE.sched.key, JSON.stringify(["a", "b"]));
    const b = parsed(makeBackup(full(), read, NOW));
    expect(b.save).toEqual(full());
    expect(b.labs.sched).toEqual(["a", "b"]);
    expect(b.labs.vm).toEqual([]);
    expect(b.exportedAt).toBe(NOW.toISOString());
  });

  it("restores progress and can put the old progress back", () => {
    store.set(LABS_DONE.vm.key, JSON.stringify(["mine"]));
    updateSave((s): SaveData => ({ ...s, starter: "bytling", badges: ["basics"] }));
    const before = getSave();
    const theirs = parsed(makeBackup(full(), () => null, NOW));

    expect(canUndoImport()).toBe(false);
    expect(restoreBackup(theirs, NOW)).toBe(true);
    expect(getSave()).toMatchObject({ starter: "ramster", badges: ["basics", "processes"] });
    expect(parseSave(read("kernel-clash-save-v1"))).toEqual(getSave());
    expect(JSON.parse(read(LABS_DONE.vm.key)!)).toEqual([]);

    expect(canUndoImport()).toBe(true);
    expect(undoImport()).toBe(true);
    expect(getSave()).toEqual(before);
    expect(JSON.parse(read(LABS_DONE.vm.key)!)).toEqual(["mine"]);
    expect(store.has(UNDO_KEY)).toBe(false);
  });

  it("changes nothing when storage can't be written", () => {
    updateSave((s) => ({ ...s, starter: "bytling" }));
    const before = getSave();
    failWrites = true;
    expect(restoreBackup(parsed(makeBackup(full(), () => null, NOW)), NOW)).toBe(false);
    expect(getSave()).toEqual(before);
  });

  it("caps and cleans lab solves", () => {
    const b = parsed(JSON.stringify({ app: "kernel-clash", format: 1, save: DEFAULT_SAVE, labs: { shell: ["a", "a", 3, "b", "c", "d", "e"], nope: ["x"] } }));
    expect(b.labs.shell).toEqual(["a", "b", "c", "d"]);
    expect(b.labs).not.toHaveProperty("nope");
  });

  it("refuses anything that isn't a readable backup", () => {
    const wrap = (x: object) => JSON.stringify({ app: "kernel-clash", format: 1, ...x });
    for (const text of ["", "   ", "{", "null", "[]", JSON.stringify(DEFAULT_SAVE), wrap({}), wrap({ save: {} }), wrap({ save: { version: 2, badges: [] } }), JSON.stringify({ app: "kernel-clash", format: 2, save: DEFAULT_SAVE }), "x".repeat(1_000_001)])
      expect(parseBackup(text).ok, text.slice(0, 80)).toBe(false);
  });
});
