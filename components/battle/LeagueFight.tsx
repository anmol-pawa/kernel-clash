"use client";
import { Rich } from "@/components/ui/Rich";
import { plainCode } from "@/lib/codeSpans";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pixel } from "@/app/fonts";
import { GanttChart } from "@/components/lesson/Gantt";
import { HpBox, MessageBox, MoveInfo } from "@/components/ui/kit";
import { AlgoPicker, Gantt, MetricsTable } from "@/components/world/SchedLab";
import { ALL_FOES, CHAMPION, type Elite } from "@/content/league";
import { leagueCards, leagueSnippet } from "@/content/leagueCards";
import { isEvolved, starterById, starterFighter, starterMaxHp } from "@/content/starters";
import { SoundMenu, useMusic } from "@/components/ui/Sound";
import { music, sfx } from "@/game/audio/synth";
import { advance, cardsStatus, foeHp, foeState, MAX_FAILS, playerHp, startRun, type Run } from "@/game/engine/league";
import { cardKey } from "@/game/engine/leitner";
import { correctionText, grade, type Question, type Response } from "@/game/engine/question";
import type { MoveType } from "@/game/engine/types";
import { levelFor, xpProgress, xpYield } from "@/game/engine/xp";
import type { CreatureStage } from "@/game/render/stage";
import { CONC_CHALLENGES, CONC_PATCHES, checkConcChallenge } from "@/game/sim/concLab";
import { J_CHALLENGES, checkJChallenge, type JMode } from "@/game/sim/journalLab";
import { gradeVmChallenge, VM_CHALLENGES, type VmPolicy } from "@/game/sim/vmLab";
import { CHALLENGES, gradeChallenge, runAlgo, type AlgoConfig } from "@/game/sim/schedLab";
import { ELITE_ART, partnerArt } from "@/game/sprites/index";
import { dayKey } from "@/game/engine/daily";
import type { CreatureArt } from "@/lib/creature";
import { getSave, recordAnswer, saveHallEntry, saveLeagueWin, saveXp, useSave, xpOf } from "@/lib/save";
import { useTypewriter } from "@/lib/typewriter";
import { AnswerPanel, type Reveal } from "./AnswerPanel";
import { END_BUTTON } from "./Battle";
import { ConcFightLab } from "./ConcFightLab";
import { JournalFightLab } from "./JournalFightLab";
import { NoStarter } from "./GymGates";
import { fightVmConfig, VmFightLab } from "./VmFightLab";

const noSub = () => () => {};
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const ELITE_LEVEL = 18;
const CHAMPION_LEVEL = 22;
/** how each foe hits back, and which gym's backdrop it fights in */
const STYLE: Record<string, { attack: MoveType; scene: string }> = {
  scheduler: { attack: "scheduler", scene: "scheduling" },
  memory: { attack: "memory", scene: "memory" },
  concurrency: { attack: "sync", scene: "sync" },
  storage: { attack: "io", scene: "storage" },
  champion: { attack: "process", scene: "interview" },
};

/** Gate for a League fight: needs a partner and every badge. */
export function LeagueFight({ foeId }: { foeId: string }) {
  const save = useSave();
  // the save lives in localStorage, so wait for the client before deciding
  const hydrated = useSyncExternalStore(noSub, () => true, () => false);
  const foe = ALL_FOES.find((e) => e.id === foeId)!;
  if (!hydrated) return <main className="h-dvh bg-[#100e24]" />;
  if (!save.starter) return <NoStarter />;
  if (foeState(foe.id, save.league, save.badges) === "locked")
    return (
      <main className="flex h-dvh items-center justify-center bg-[#100e24] p-4">
        <div className="msg-box flex max-w-sm flex-col gap-3 p-4 text-center" data-testid="league-locked">
          <p className="font-pixel text-[11px] leading-5">THE LEAGUE IS LOCKED</p>
          <p className="text-[15px]">{foe.id === CHAMPION.id ? "Earn all the gym badges and beat all four elites before you face the Champion." : "Earn all the gym badges before you challenge an elite."}</p>
          <Link href="/map" className={END_BUTTON}>
            ◀ BACK TO MAP
          </Link>
        </div>
      </main>
    );
  return <Fight foe={foe} />;
}

/** What the bottom panel is asking for. */
type Turn = { kind: "wait" } | { kind: "card"; q: Question } | { kind: "code"; q: Question } | { kind: "lab" } | { kind: "over"; won: boolean };

/** The fight itself: cards, then a lab, then a code round, on one battle stage. */
function Fight({ foe }: { foe: Elite }) {
  const art: CreatureArt = ELITE_ART[foe.id];
  const style = STYLE[foe.id];
  // fixed at mount, so saving XP after a win doesn't rebuild the scene
  const [me] = useState(() => {
    const save = getSave();
    const starter = starterById(save.starter!);
    const xp = xpOf(save, starter.id);
    const evolved = isEvolved(starter, save.evolved);
    return { id: starter.id, xp, art: partnerArt(starter, evolved), fighter: starterFighter(starter, xp, evolved), maxHp: starterMaxHp(starter, levelFor(xp), evolved) };
  });
  const phases = foe.phases.length;
  const champion = foe.id === CHAMPION.id;
  const foeLevel = champion ? CHAMPION_LEVEL : ELITE_LEVEL;
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<CreatureStage | null>(null);
  const reduced = useSyncExternalStore(noSub, prefersReducedMotion, () => false);
  const [msg, setMsg] = useState({ text: `${foe.name.toUpperCase()} blocks the way! ${foe.blurb}`, id: 0 });
  const [waiting, setWaiting] = useState(false);
  const [turn, setTurn] = useState<Turn>({ kind: "wait" });
  const [turnId, setTurnId] = useState(0);
  const [busy, setBusy] = useState(true);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [hp, setHp] = useState({ player: me.fighter.hp, foe: foeHp(phases, 0) });
  const [phaseNo, setPhaseNo] = useState(0);
  const [cfg, setCfg] = useState<AlgoConfig>({ id: "fcfs", quantum: 3 });
  const [ran, setRan] = useState<AlgoConfig | null>(null);
  const [policy, setPolicy] = useState<VmPolicy>("fifo");
  const [vmRan, setVmRan] = useState<VmPolicy | null>(null);
  // null = the broken program as it stands (the first candidate)
  const [fix, setFix] = useState<string | null>(null);
  const [fixRan, setFixRan] = useState<string | null>(null);
  const [jmode, setJmode] = useState<JMode>("none");
  const [jRan, setJRan] = useState<JMode | null>(null);
  const run = useRef<Run>(startRun(foe));
  const cards = useRef({ deck: [] as Question[], i: 0, right: 0, wrong: 0, draws: 0 });
  const typed = useRef<(() => void) | null>(null);
  const tapped = useRef<(() => void) | null>(null);
  const tw = useTypewriter(plainCode(msg.text), { instant: reduced, onTick: sfx.blip });
  const P = me.fighter.name.toUpperCase();
  useMusic(champion ? "champion" : "league");
  const F = art.name.toUpperCase();

  useEffect(() => {
    if (tw.done && typed.current) {
      const r = typed.current;
      typed.current = null;
      r();
    }
  }, [tw.done, msg.id]);

  const show = (text: string) => setMsg((m) => ({ text, id: m.id + 1 }));
  const say = (text: string) =>
    new Promise<void>((r) => {
      typed.current = r;
      show(text);
    });
  const pause = () =>
    new Promise<void>((r) => {
      setWaiting(true);
      tapped.current = () => {
        setWaiting(false);
        r();
      };
    });
  function tap() {
    if (!tw.done) return tw.skip();
    const r = tapped.current;
    tapped.current = null;
    if (r) {
      sfx.click();
      r();
    }
  }

  function ask(next: Turn, prompt: string) {
    setTurn(next);
    setTurnId((n) => n + 1);
    show(prompt);
    setBusy(false);
  }

  /** Set up the current phase (a retried cards phase draws a fresh hand). */
  async function enter() {
    const n = run.current.phase;
    const phase = foe.phases[n];
    setTurn({ kind: "wait" });
    setPhaseNo(n);
    setHp((v) => ({ ...v, foe: foeHp(phases, n) }));
    const head = `ROUND ${n + 1}/${phases}`;
    if (phase.kind === "cards") {
      const c = cards.current;
      c.draws += 1;
      c.deck = leagueCards(phase, Math.floor(Date.now() / 1000) + c.draws * 7919, getSave().leitner, Date.now());
      c.i = c.right = c.wrong = 0;
      await say(`${head}: CARDS. Get ${phase.need} of ${phase.asked} right.`);
      await pause();
      ask({ kind: "card", q: c.deck[0] }, c.deck[0].prompt);
    } else if (phase.kind === "lab") {
      const pickWhat = phase.lab === "vm" ? "replacement policy" : phase.lab === "conc" ? "fix" : phase.lab === "journal" ? "journaling mode" : "scheduler";
      await say(`${head}: LAB. Pick a ${pickWhat} before you see it run.`);
      await pause();
      setRan(null);
      setVmRan(null);
      setFixRan(null);
      setJRan(null);
      ask({ kind: "lab" }, [...CHALLENGES, ...VM_CHALLENGES, ...CONC_CHALLENGES, ...J_CHALLENGES].find((c) => c.id === phase.challenge)!.goal);
    } else {
      const q = leagueSnippet(phase.snippet!)!;
      await say(`${head}: CODE. Read before you tap.`);
      await pause();
      ask({ kind: "code", q }, q.prompt);
    }
  }

  useEffect(() => {
    let dead = false;
    let st: CreatureStage | null = null;
    (async () => {
      const { CreatureStage } = await import("@/game/render/stage");
      if (dead || !host.current) return;
      st = await CreatureStage.create(host.current, { player: me.art, foe: art, reducedMotion: reduced, font: pixel.style.fontFamily, scene: style.scene });
      if (dead) return st.destroy();
      stage.current = st;
      await st.intro();
      if (dead) return;
      await say(`${foe.name.toUpperCase()} sends out ${F}! Go, ${P}!`);
      await pause();
      if (!dead) await enter();
    })();
    return () => {
      dead = true;
      st?.destroy();
      stage.current = null;
    };
    // the stage is built once per fight
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  /** Apply a finished phase: hit or counter, then the next round, a retry or the end. */
  async function settle(passed: boolean) {
    const before = run.current;
    const after = advance(before, foe, passed);
    run.current = after;
    setTurn({ kind: "wait" });
    const st = stage.current;
    if (passed) {
      sfx.cast(style.attack);
      setHp((v) => ({ ...v, foe: foeHp(phases, after.phase) }));
      await say(`Round cleared! ${F} reels.`);
      await wait(600);
    } else {
      const left = playerHp(me.fighter.maxHp, after.fails);
      sfx.miss();
      await say(`Round failed. ${F} strikes!`);
      await st?.attack("foe", style.attack, playerHp(me.fighter.maxHp, before.fails) - left, false);
      sfx.hurt();
      setHp((v) => ({ ...v, player: left }));
    }
    if (after.status === "won") {
      music.stop();
      sfx.faint();
      await st?.faint("foe");
      sfx.victory();
      // save first, so leaving during the lines below keeps the win
      saveLeagueWin(foe.id);
      const gain = xpYield(foeLevel, true);
      saveXp(me.id, me.xp + gain);
      if (champion) {
        const { evolved } = getSave();
        saveHallEntry({ day: dayKey(new Date()), partner: me.id, evolved: evolved.includes(me.id), level: levelFor(me.xp + gain) });
      }
      await say(`${F} was defeated! ${P} gained ${gain} XP!`);
      await pause();
      await say(champion ? "You beat the Champion! The league is yours." : `You beat the ${foe.name}!`);
      setTurn({ kind: "over", won: true });
    } else if (after.status === "lost") {
      music.stop();
      sfx.faint();
      await st?.faint("player");
      sfx.defeat();
      await say(`${P} fainted… Study up and try again.`);
      setTurn({ kind: "over", won: false });
    } else {
      if (!passed) {
        const tries = MAX_FAILS - after.fails;
        await say(`${tries} ${tries === 1 ? "try" : "tries"} left. Same round again.`);
        await pause();
      }
      await enter();
    }
  }

  async function answer(r: Response) {
    if (busy || (turn.kind !== "card" && turn.kind !== "code")) return;
    setBusy(true);
    const q = turn.q;
    const correct = grade(q, r);
    recordAnswer(cardKey(q), correct);
    const phase = foe.phases[run.current.phase];
    const st = stage.current;
    const c = cards.current;
    let status: "playing" | "passed" | "failed";
    if (turn.kind === "card") {
      if (correct) c.right += 1;
      else c.wrong += 1;
      status = cardsStatus(c.right, c.wrong, phase.asked!, phase.need!);
    } else status = correct ? "passed" : "failed";
    // a code round that can be retried keeps its answer hidden
    const hide = turn.kind === "code" && !correct && run.current.fails + 1 < MAX_FAILS;
    if (!hide) setReveal({ response: r, correct });
    if (correct) {
      sfx.cast(q.move.type);
      const share = turn.kind === "card" ? c.right / phase.need! : 1;
      const left = foeHp(phases, run.current.phase, share);
      const damage = hp.foe - left;
      await Promise.all([say(`${P} used ${q.move.name.toUpperCase()}!`), st?.attack("player", q.move.type, damage, false).then(() => sfx.hit(false))]);
      setHp((v) => ({ ...v, foe: left }));
    } else {
      sfx.miss();
      await say(hide ? "Not there. Read it again." : `Wrong! ${F} strikes back!`);
      // the HP is only lost when the round is (settle does that)
      if (status === "playing") await st?.attack("foe", style.attack, 0, false);
    }
    if (!hide) {
      const correction = correct ? null : correctionText(q);
      if (correction) {
        await say(correction);
        await pause();
      }
      setExplaining(true);
      await say(q.explain);
    }
    await pause();
    setExplaining(false);
    setReveal(null);
    if (status === "playing") {
      c.i += 1;
      const next = c.deck[c.i];
      ask({ kind: "card", q: next }, next.prompt);
    } else await settle(status === "passed");
  }

  async function runLab() {
    const phase = foe.phases[run.current.phase];
    if (busy || turn.kind !== "lab") return;
    setBusy(true);
    if (phase.lab === "vm") {
      const vm = VM_CHALLENGES.find((x) => x.id === phase.challenge)!;
      const g = gradeVmChallenge(vm, fightVmConfig(vm, policy));
      setVmRan(policy);
      await say(g.ok ? "Goal met!" : `Goal missed: ${g.stats.faults} page faults. ${vm.hint}`);
      await pause();
      return settle(g.ok);
    }
    if (phase.lab === "conc") {
      const cc = CONC_CHALLENGES.find((x) => x.id === phase.challenge)!;
      const picked = CONC_PATCHES[cc.id]!.find((p) => p.id === fix) ?? CONC_PATCHES[cc.id]![0]!;
      const g = checkConcChallenge(cc, picked.src);
      setFixRan(picked.id);
      await say(g.passed ? "Goal met!" : `Goal missed. ${cc.hint}`);
      await pause();
      return settle(g.passed);
    }
    if (phase.lab === "journal") {
      const jc = J_CHALLENGES.find((x) => x.id === phase.challenge)!;
      const ok = checkJChallenge(jc, jmode);
      setJRan(jmode);
      await say(ok ? "Goal met!" : "Goal missed. Look for a red crash point, or data written twice.");
      await pause();
      return settle(ok);
    }
    const ch = CHALLENGES.find((x) => x.id === phase.challenge)!;
    const g = gradeChallenge(ch, cfg);
    setRan(cfg);
    await say(g.ok ? "Goal met!" : `Goal missed: average wait ${Number(g.metrics.avgWaiting.toFixed(2))}. ${ch.hint}`);
    await pause();
    await settle(g.ok);
  }

  const labPhase = foe.phases.find((p) => p.kind === "lab")!;
  const challenge = CHALLENGES.find((c) => c.id === labPhase.challenge);
  const vmChallenge = VM_CHALLENGES.find((c) => c.id === labPhase.challenge);
  const patches = CONC_PATCHES[labPhase.challenge!];
  const q = turn.kind === "card" || turn.kind === "code" ? turn.q : null;
  const chart = explaining ? q?.gantt : !busy ? q?.chart : undefined;
  const level = levelFor(me.xp);

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-[#100e24] land:flex-row">
      <div className="relative min-h-0 flex-1">
        <h1 className="sr-only">{`League fight: ${P} versus ${foe.name}`}</h1>
        <div ref={host} className="absolute inset-0" role="img" aria-label={`Battle scene: ${P} facing ${F}`} data-testid="stage" />
        <HpBox name={art.name} level={foeLevel} hp={hp.foe} maxHp={foeHp(phases, 0)} className={`absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] land:left-2 land:top-2 sm:left-6 sm:w-60 ${champion ? "w-52 land:w-52 land:sm:w-52" : "w-44 land:w-44 land:sm:w-44"}`} />
        <span className="gb-box absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] px-2 py-1 font-pixel text-[8px]" data-testid="round">
          ROUND {Math.min(phaseNo + 1, phases)}/{phases}
        </span>
        <SoundMenu className="absolute right-3 top-[calc(max(0.75rem,env(safe-area-inset-top))+2.25rem)] land:right-2" />
        <HpBox name={me.fighter.name} level={level} hp={hp.player} maxHp={me.fighter.maxHp} xp={xpProgress(me.xp)} side="player" className="absolute bottom-3 right-3 w-48 land:bottom-2 land:right-2 land:w-40 sm:right-6 sm:w-64 land:sm:w-40" />
        {chart && (
          <div className="pointer-events-none absolute inset-x-3 top-1/2 mx-auto max-w-md -translate-y-1/2 border-4 border-[#1a1430] bg-[#2a2440] p-1">
            <GanttChart gantt={chart} />
          </div>
        )}
      </div>

      <section className="max-h-[68dvh] shrink-0 overflow-y-auto border-t-4 border-[#1f1a3a] bg-[#2a2440] p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:p-3 land:max-h-none land:w-[52%] land:border-l-4 land:border-t-0 land:py-2 land:pl-[max(0.625rem,env(safe-area-inset-left))] land:pr-[max(0.625rem,env(safe-area-inset-right))]">
        <div className="mx-auto grid max-w-5xl gap-2.5 lg:grid-cols-2 lg:items-start">
          <MessageBox fullText={msg.text} waiting={waiting} onTap={tap}>
            <Rich text={msg.text} upTo={tw.shown.length} />
          </MessageBox>
          {turn.kind === "over" ? (
            <div className="flex gap-2.5 lg:flex-col" data-testid="end-actions">
              {!turn.won && (
                <button type="button" onClick={() => location.reload()} className={END_BUTTON}>
                  ▶ TRY AGAIN
                </button>
              )}
              {turn.won && champion && (
                <Link href="/league/hall" className={END_BUTTON} data-testid="to-hall">
                  ▶ HALL OF FAME
                </Link>
              )}
              <Link href="/league" className={END_BUTTON} data-testid="to-league">
                ▶ THE LEAGUE
              </Link>
            </div>
          ) : turn.kind === "lab" && patches ? (
            <ConcFightLab challengeId={labPhase.challenge!} pick={fix ?? patches[0]!.id} ran={fixRan} busy={busy} onPick={setFix} onRun={runLab} />
          ) : turn.kind === "lab" && labPhase.lab === "journal" ? (
            <JournalFightLab mode={jmode} ran={jRan} busy={busy} onPick={setJmode} onRun={runLab} />
          ) : turn.kind === "lab" && vmChallenge ? (
            <VmFightLab challenge={vmChallenge} policy={policy} ran={vmRan} busy={busy} onPick={setPolicy} onRun={runLab} />
          ) : turn.kind === "lab" && challenge ? (
            <div className="gb-box flex flex-col gap-2 p-2.5 text-[var(--box-ink)]" data-testid="league-lab">
              <p className="font-pixel text-[8px] leading-4">{challenge.jobs.map((j) => `${j.name}: arrives ${j.arrival}, burst ${j.burst}`).join(" · ")}</p>
              <AlgoPicker
                id="league"
                cfg={cfg}
                allowed={challenge.allowed}
                onChange={(c) => {
                  if (!busy) {
                    setCfg(c);
                    setRan(null);
                  }
                }}
              />
              {ran ? (
                <>
                  <Gantt s={runAlgo(challenge.jobs, ran)} jobs={challenge.jobs} label="League" />
                  <MetricsTable s={runAlgo(challenge.jobs, ran)} jobs={challenge.jobs} testid="metrics-league" />
                </>
              ) : (
                <button type="button" onClick={runLab} disabled={busy} data-testid="league-run" className="gb-box min-h-12 bg-[#ffe27a] font-pixel text-[11px] disabled:opacity-50">
                  ▶ RUN IT
                </button>
              )}
            </div>
          ) : q ? (
            <div className="flex flex-col gap-1.5">
              <MoveInfo {...q.move} effect={1} />
              <AnswerPanel key={turnId} q={q} disabled={busy} reveal={reveal} onSubmit={answer} />
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
