import { Fragment } from "react";
import { clipSpans, codeSpans } from "@/lib/codeSpans";

/**
 * Prose with `backtick` spans drawn as code chips. The chip brings its own
 * colours, so it reads on both the cream boxes and the dark screens. `upTo`
 * shows only that many visible characters (typed-out text).
 */
export function Rich({ text, upTo }: { text: string; upTo?: number }) {
  const spans = codeSpans(text);
  return (
    <>
      {(upTo === undefined ? spans : clipSpans(spans, upTo)).map((s, i) =>
        s.code ? (
          <code key={i} className="rounded-[2px] bg-[#2a2440] px-1 font-mono text-[0.9em] text-[#ffe27a] [overflow-wrap:anywhere]">
            {s.text}
          </code>
        ) : (
          <Fragment key={i}>{s.text}</Fragment>
        ),
      )}
    </>
  );
}
