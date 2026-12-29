/**
 * Save export and import. Progress lives in this browser's storage only, so a
 * backup is how it moves to another browser or survives a cleared one. It holds
 * the game save and the lab solves (stored under their own keys). Sound
 * settings are left out: they belong to the device.
 */
import { LABS_DONE, type LabId } from "./labs";
import { getSave, parseSave, updateSave, type SaveData } from "./save";

export const BACKUP_APP = "kernel-clash";
export const BACKUP_FORMAT = 1;
/** Where the progress an import replaced is kept, so the import can be undone. */
export const UNDO_KEY = "kernel-clash-before-import";
/** Far above any real save; stops a wrong file from freezing the page. */
const MAX_CHARS = 1_000_000;

export interface Backup {
  /** ISO time the backup was made, or null if it doesn't say */
  exportedAt: string | null;
  save: SaveData;
  /** solved challenge ids per lab */
  labs: Record<LabId, string[]>;
}

export type ParsedBackup = { ok: true; backup: Backup } | { ok: false; error: string };

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Distinct strings, no more than the lab has challenges. */
const solvedIds = (v: unknown, total: number): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))].slice(0, total) : []);

function readLabs(read: (key: string) => unknown): Record<LabId, string[]> {
  return Object.fromEntries(Object.entries(LABS_DONE).map(([id, { total }]) => [id, solvedIds(read(id), total)])) as Record<LabId, string[]>;
}

export function makeBackup(save: SaveData, read: (key: string) => string | null, now: Date): string {
  const labs = readLabs((id) => {
    try {
      return JSON.parse(read(LABS_DONE[id as LabId].key) ?? "[]");
    } catch {
      return [];
    }
  });
  return JSON.stringify({ app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: now.toISOString(), save, labs });
}

/** Check a backup before anything is written. A save from any older version of the game is accepted. */
export function parseBackup(text: string): ParsedBackup {
  const fail = (error: string): ParsedBackup => ({ ok: false, error });
  if (!text.trim()) return fail("There's nothing to read.");
  if (text.length > MAX_CHARS) return fail("That's too big to be a Kernel Clash backup.");
  let d: unknown;
  try {
    d = JSON.parse(text.trim());
  } catch {
    return fail("That isn't a complete backup. Copy the whole text, or pick the file again.");
  }
  if (!isObject(d) || d.app !== BACKUP_APP) return fail("That isn't a Kernel Clash backup.");
  if (d.format !== BACKUP_FORMAT) return fail("This backup was made by a different version of the game. Reload to update, then try again.");
  // every save shape since the first has had a version and a badge list
  if (!isObject(d.save) || d.save.version !== 1 || !Array.isArray(d.save.badges)) return fail("The backup has no readable save in it.");
  const labs = isObject(d.labs) ? d.labs : {};
  return {
    ok: true,
    backup: {
      exportedAt: typeof d.exportedAt === "string" && !Number.isNaN(Date.parse(d.exportedAt)) ? d.exportedAt : null,
      save: parseSave(JSON.stringify(d.save)),
      labs: readLabs((id) => labs[id]),
    },
  };
}

function write({ save, labs }: Backup) {
  // labs first: saving re-checks achievements, which count lab solves
  for (const [id, { key }] of Object.entries(LABS_DONE)) localStorage.setItem(key, JSON.stringify(labs[id as LabId]));
  updateSave(() => save);
}

/** Replace all progress with a backup. Returns false, changing nothing, if storage can't be written. */
export function restoreBackup(backup: Backup, now = new Date()): boolean {
  try {
    localStorage.setItem(UNDO_KEY, makeBackup(getSave(), (k) => localStorage.getItem(k), now));
    write(backup);
    return true;
  } catch {
    return false;
  }
}

export function canUndoImport(): boolean {
  try {
    return localStorage.getItem(UNDO_KEY) !== null;
  } catch {
    return false;
  }
}

/** Put back the progress the last import replaced. */
export function undoImport(): boolean {
  try {
    const before = parseBackup(localStorage.getItem(UNDO_KEY) ?? "");
    if (!before.ok) return false;
    write(before.backup);
    localStorage.removeItem(UNDO_KEY);
    return true;
  } catch {
    return false;
  }
}
