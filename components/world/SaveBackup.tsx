"use client";
import { useState } from "react";
import { GYMS } from "@/content/gyms";
import { canUndoImport, makeBackup, parseBackup, restoreBackup, undoImport, type Backup } from "@/lib/backup";
import { dayKey } from "@/game/engine/daily";
import { getSave, type SaveData } from "@/lib/save";

const BUTTON = "min-h-11 flex-1 rounded-[4px] border-2 border-[#1a1430] bg-white px-2 font-pixel text-[8px] leading-4 text-[#1a1430]";
const HOT = `${BUTTON} !bg-[#ffe27a]`;

const summary = (s: SaveData) => `${s.badges.length}/${GYMS.length} badges, ${s.caught.length} creatures recorded, ${s.lessons.length} lesson checks`;

/** Export progress to a file or the clipboard, and bring it back. */
export function SaveBackup({ save }: { save: SaveData }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState<Backup | null>(null);
  const [undo, setUndo] = useState(() => canUndoImport());

  const current = () => makeBackup(getSave(), (k) => localStorage.getItem(k), new Date());

  function download() {
    const url = URL.createObjectURL(new Blob([current()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `kernel-clash-save-${dayKey(new Date())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Backup file made. Keep it somewhere safe.");
  }

  async function copy() {
    const backup = current();
    try {
      await navigator.clipboard.writeText(backup);
      setStatus("Copied. Paste it into a note, or into this box on the other device.");
    } catch {
      setText(backup);
      setPending(null);
      setStatus("Couldn't copy for you: select all the text in the box below and copy it.");
    }
  }

  function check(raw: string) {
    const r = parseBackup(raw);
    setPending(r.ok ? r.backup : null);
    setStatus(r.ok ? "" : r.error);
  }

  async function pick(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ""; // so the same file can be picked again
    if (!file) return;
    try {
      check(await file.text());
    } catch {
      setStatus("Couldn't read that file.");
    }
  }

  function confirm() {
    if (!pending) return;
    const ok = restoreBackup(pending);
    setStatus(ok ? "Backup loaded." : "This browser wouldn't save it. Nothing was changed.");
    setPending(null);
    setText("");
    setUndo(canUndoImport());
  }

  return (
    <section className="gb-box flex flex-col gap-2 p-3" aria-label="Save backup" data-testid="save-backup">
      <h2 className="font-pixel text-[10px]">SAVE BACKUP</h2>
      <p className="text-[14px] leading-snug text-[#5a5078]">Progress is stored only in this browser. Back it up to move it, for example from Safari to the Home Screen app.</p>
      <div className="flex gap-2">
        <button type="button" onClick={download} className={BUTTON} data-testid="backup-download">
          SAVE FILE
        </button>
        <button type="button" onClick={copy} className={BUTTON} data-testid="backup-copy">
          COPY TEXT
        </button>
      </div>
      <label className={`${BUTTON} flex cursor-pointer items-center justify-center focus-within:outline-2`}>
        LOAD A BACKUP FILE
        <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => pick(e.currentTarget)} data-testid="backup-file" />
      </label>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setPending(null);
        }}
        rows={3}
        placeholder="…or paste a backup here"
        aria-label="Backup text"
        spellCheck={false}
        className="w-full resize-y rounded-[4px] border-2 border-[#1a1430] bg-white p-2 font-mono text-base text-[#1a1430]"
        data-testid="backup-text"
      />
      <button type="button" onClick={() => check(text)} disabled={!text.trim()} className={`${BUTTON} disabled:opacity-50`} data-testid="backup-check">
        CHECK PASTED TEXT
      </button>
      <p role="status" className="text-[14px] leading-snug" data-testid="backup-status">
        {status}
      </p>
      {pending ? (
        <div className="flex flex-col gap-2 rounded-[4px] border-2 border-[#b8641a] bg-[#fff2b0] p-2 text-[14px] leading-snug text-[#1a1430]" data-testid="backup-confirm">
          <p>
            Backup{pending.exportedAt ? ` from ${dayKey(new Date(pending.exportedAt))}` : ""}: {summary(pending.save)}.
          </p>
          <p>It replaces what you have now: {summary(save)}.</p>
          <div className="flex gap-2">
            <button type="button" onClick={confirm} className={HOT} data-testid="backup-replace">
              REPLACE MY PROGRESS
            </button>
            <button type="button" onClick={() => setPending(null)} className={BUTTON}>
              CANCEL
            </button>
          </div>
        </div>
      ) : null}
      {undo ? (
        <button
          type="button"
          onClick={() => {
            setStatus(undoImport() ? "Import undone." : "Couldn't undo the import.");
            setPending(null);
            setUndo(canUndoImport());
          }}
          className={BUTTON}
          data-testid="backup-undo"
        >
          UNDO LAST IMPORT
        </button>
      ) : null}
    </section>
  );
}
