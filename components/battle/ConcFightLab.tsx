import { CONC_PATCHES, runConc, verdict } from "@/game/sim/concLab";

/** Thread programs side by side, one column per thread. */
function Threads({ src }: { src: string }) {
  const cols = src.split(/^(?=thread )/m).filter((c) => c.startsWith("thread "));
  return (
    <div className="grid grid-cols-2 gap-1" data-testid="league-program">
      {cols.map((c) => (
        <pre key={c.slice(0, 8)} className="overflow-x-auto bg-[#1a1430] p-2 font-mono text-[14px] leading-[1.15rem] text-[#e6efc8]">
          {c.trimEnd()}
        </pre>
      ))}
    </div>
  );
}

/**
 * The League's concurrency lab: pick a fix, then the interleaving explorer tries
 * every schedule. A bad pick shows the shortest schedule that hangs it.
 */
export function ConcFightLab({ challengeId, pick, ran, busy, onPick, onRun }: { challengeId: string; pick: string; ran: string | null; busy: boolean; onPick: (id: string) => void; onRun: () => void }) {
  const patches = CONC_PATCHES[challengeId]!;
  const shown = patches.find((p) => p.id === (ran ?? pick))!;
  const run = ran ? runConc(shown.src) : null;
  const v = run?.ok ? verdict(run.report) : null;
  return (
    <div className="gb-box flex flex-col gap-2 p-2.5 text-[var(--box-ink)]" data-testid="league-lab">
      <p className="font-pixel text-[8px] leading-4">{shown.label.toUpperCase()}</p>
      {/^spurious$/m.test(shown.src) && <p className="text-[13px] leading-4">POSIX rules: a sleeper may also wake without a signal.</p>}
      <Threads src={shown.src} />
      {v ? (
        <div data-testid="league-verdict">
          <p className="border-2 border-[#1a1430] p-2 text-[14px]" style={{ background: v.safe ? "#9fe0b0" : "#f0a0a0" }}>{v.text}</p>
          {v.trace.length ? (
            <ol className="mt-1 list-decimal bg-[#1a1430] py-2 pl-8 pr-2 text-[13px] leading-5 text-[#e6efc8]" aria-label="shortest bad schedule">
              {v.trace.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="candidate fix">
            {patches.map((p) => (
              <button key={p.id} type="button" aria-pressed={pick === p.id} disabled={busy} data-testid={`league-fix-${p.id}`} onClick={() => onPick(p.id)} className={`gb-box min-h-11 px-1 text-[13px] leading-4 ${pick === p.id ? "bg-[#ffe27a]" : ""}`}>
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onRun} disabled={busy} data-testid="league-run" className="gb-box min-h-12 bg-[#ffe27a] font-pixel text-[11px] disabled:opacity-50">
            ▶ CHECK EVERY SCHEDULE
          </button>
        </>
      )}
    </div>
  );
}
