import { pageAddress, runTrace, CHALLENGE_START, type VmChallenge, type VmConfig, type VmPolicy } from "@/game/sim/vmLab";

export const fightVmConfig = (ch: VmChallenge, policy: VmPolicy): VmConfig => ({ ...CHALLENGE_START, ...ch.fixed, policy });

/**
 * The League's memory lab: pick a replacement policy before seeing it run.
 * The result strip shows every reference, faults highlighted.
 */
export function VmFightLab({ challenge, policy, ran, busy, onPick, onRun }: { challenge: VmChallenge; policy: VmPolicy; ran: VmPolicy | null; busy: boolean; onPick: (p: VmPolicy) => void; onRun: () => void }) {
  const cfg = fightVmConfig(challenge, ran ?? policy);
  const stats = ran ? runTrace(cfg, challenge.pages.map((p) => pageAddress(cfg, p))) : null;
  return (
    <div className="gb-box flex flex-col gap-2 p-2.5 text-[var(--box-ink)]" data-testid="league-lab">
      <p className="font-pixel text-[8px] leading-4">
        {cfg.frames} FRAMES · {challenge.pages.length} PAGE REFERENCES
      </p>
      <ol className="grid grid-cols-10 gap-0.5 text-center font-mono text-[14px]" aria-label="reference string">
        {challenge.pages.map((p, i) => {
          const fault = stats?.steps[i].outcome.startsWith("fault");
          return (
            <li key={i} className={`border-2 border-[#1a1430] ${fault ? "bg-[#a02040] text-white" : stats ? "bg-[#bfe8a0]" : "bg-white"}`} aria-label={stats ? `page ${p}: ${fault ? "fault" : "hit"}` : `page ${p}`}>
              {p}
            </li>
          );
        })}
      </ol>
      {stats ? (
        <p className="font-pixel text-[9px] leading-4" data-testid="league-faults">
          {ran!.toUpperCase()}: {stats.faults} FAULTS (RED)
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="replacement policy">
            {(["fifo", "lru"] as const).map((p) => (
              <button key={p} type="button" aria-pressed={policy === p} disabled={busy} data-testid={`league-${p}`} onClick={() => onPick(p)} className={`gb-box min-h-11 font-pixel text-[10px] ${policy === p ? "bg-[#ffe27a]" : ""}`}>
                {p.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" onClick={onRun} disabled={busy} data-testid="league-run" className="gb-box min-h-12 bg-[#ffe27a] font-pixel text-[11px] disabled:opacity-50">
            ▶ RUN IT
          </button>
        </>
      )}
    </div>
  );
}
