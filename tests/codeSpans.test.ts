import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AnswerPanel } from "@/components/battle/AnswerPanel";
import { MessageBox } from "@/components/ui/kit";
import { Rich } from "@/components/ui/Rich";
import { INTERVIEW_CHAINS } from "@/content/interviewChains";
import { LESSONS } from "@/content/lessons";
import { POOLS } from "@/content/pools";
import { correctionText, type Question, type Response } from "@/game/engine/question";
import { clipSpans, codeSpans, plainCode } from "@/lib/codeSpans";

describe("code spans", () => {
  it("pairs backticks and leaves a lone one literal", () => {
    expect(codeSpans("run `ls` now")).toEqual([
      { code: false, text: "run " },
      { code: true, text: "ls" },
      { code: false, text: " now" },
    ]);
    expect(plainCode("`a` and ` b")).toBe("a and ` b");
    expect(plainCode("one ` tick")).toBe("one ` tick");
  });

  it("clips by visible characters, so typing never shows a marker", () => {
    expect(clipSpans(codeSpans("run `ls` now"), 5)).toEqual([
      { code: false, text: "run " },
      { code: true, text: "l" },
    ]);
  });

  it("the message box speaks the line without markers", () => {
    const html = renderToStaticMarkup(createElement(MessageBox, { fullText: "run `ls`" } as Parameters<typeof MessageBox>[0], "run"));
    expect(html).toContain(">run ls</span>");
  });
});

/** The rendered text a player reads outside code. */
const proseOf = (html: string) => html.replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, "").replace(/<[^>]*>/g, " ");
const rich = (text: string) => renderToStaticMarkup(createElement(Rich, { text }));

/** A response that reveals every part of a panel (an incident shows all its steps and reasons). */
const answered = (q: Question): Response | null => (q.kind === "incident" ? { kind: "incident", choices: q.steps.map((s) => (s.answer + 1) % s.options.length) } : q.kind === undefined || q.kind === "mcq" ? { kind: "mcq", choice: 0 } : null);

function expectNoBackticks(q: Question) {
  const panel = (response: Response | null) => renderToStaticMarkup(createElement(AnswerPanel, { q, disabled: false, reveal: response && { response, correct: false }, onSubmit: () => {} }));
  const pages = [panel(null), rich(q.prompt), rich(q.explain), rich(correctionText(q) ?? "")];
  const r = answered(q);
  if (r) pages.push(panel(r));
  for (const html of pages) expect(proseOf(html), q.id).not.toContain("`");
}

describe("no literal backtick on a rendered question", () => {
  const pools = Object.values(POOLS);

  it("authored pool questions", () => {
    for (const q of pools.flatMap((p) => p.authored)) expectNoBackticks(q);
  });

  it("generated questions", () => {
    for (const g of pools.flatMap((p) => p.generators)) for (let seed = 1; seed <= 20; seed++) expectNoBackticks(g.make(seed));
  });

  it("lesson checks and interview chains", () => {
    for (const l of LESSONS) expectNoBackticks(l.check);
    for (const c of INTERVIEW_CHAINS) {
      expect(proseOf(rich(c.opener)), c.id).not.toContain("`");
      for (const link of c.links) {
        expectNoBackticks(link.q);
        if (link.soft) expectNoBackticks(link.soft);
        expect(proseOf(rich(link.hint)), c.id).not.toContain("`");
      }
    }
  });
});
