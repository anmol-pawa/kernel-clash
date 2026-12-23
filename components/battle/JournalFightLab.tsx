import { JMODES, JMODE_LABEL, OUTCOME_LABEL, allCrashes, writeSequence, type JMode } from "@/game/sim/journalLab";

/**
 * The League's storage lab: pick a journaling mode from its write order, then
 * the simulator pulls the plug after every write and shows what recovery finds.
 */
export function JournalFightLab({ mode, ran, busy, onPick, onRun }: { mode: JMode; ran: JMode | null; busy: boolean; onPick: (m: JMode) => void; onRun: () => void }) {
  const shown = ran ?? mode;
  return (
    <div className="gb-box flex flex-col gap-2 p-2.5 text-[var(--box-ink)]" data-testid="league-lab">
      <p className="font-pixel text-[8px] leading-4">APPEND ONE BLOCK · {JMODE_LABEL[shown].toUpperCase()}</p>
      {ran ? (
        <ul className="flex flex-col gap-0.5 text-[13px] leading-4" data-testid="league-crashes" aria-label="every crash point">
          {allCrashes(ran).map((r) => {
            const bad = r.outcome !== "old" && r.outcome !== "new";
            return (
              <li key={r.crashAfter} className={`border-2 border-[#1a1430] px-1.5 py-0.5 ${bad ? "bg-[#f0a0a0]" : "bg-[#bfe8a0]"}`}>
                {r.crashAfter === 0 ? "Before any write" : `After write ${r.crashAfter}`}: {OUTCOME_LABEL[r.outcome]}
              </li>
            );
          })}
        </ul>
      ) : (
        <>
          <ol className="list-decimal bg-[#1a1430] py-1.5 pl-8 pr-2 text-[13px] leading-5 text-[#e6efc8]" aria-label="write order">
            {writeSequence(mode).map((s, i) => (
              <li key={i}>{s.label}</li>
            ))}
          </ol>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="journaling mode">
            {JMODES.map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} disabled={busy} data-testid={`league-jm-${m}`} onClick={() => onPick(m)} className={`gb-box min-h-11 px-1 text-[13px] leading-4 ${mode === m ? "bg-[#ffe27a]" : ""}`}>
                {JMODE_LABEL[m]}
              </button>
            ))}
          </div>
          <button type="button" onClick={onRun} disabled={busy} data-testid="league-run" className="gb-box min-h-12 bg-[#ffe27a] font-pixel text-[11px] disabled:opacity-50">
            ▶ PULL THE PLUG
          </button>
        </>
      )}
    </div>
  );
}
