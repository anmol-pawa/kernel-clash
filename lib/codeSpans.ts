/**
 * `code` spans in authored prose. Only a matched pair of backticks makes a
 * span; a lone backtick stays as typed.
 */
export interface Span {
  code: boolean;
  text: string;
}

export function codeSpans(text: string): Span[] {
  const parts = text.split("`");
  // an odd number of backticks leaves the last one literal
  if (parts.length % 2 === 0) {
    const tail = parts.pop()!;
    parts[parts.length - 1] += `\`${tail}`;
  }
  return parts.map((t, i) => ({ code: i % 2 === 1, text: t })).filter((s) => s.text !== "");
}

/** The text without its backtick markers: what is read, typed out or spoken. */
export const plainCode = (text: string) => codeSpans(text).map((s) => s.text).join("");

/** The spans of the first `n` visible characters, for text that types out. */
export function clipSpans(spans: readonly Span[], n: number): Span[] {
  const out: Span[] = [];
  let left = n;
  for (const s of spans) {
    if (left <= 0) break;
    out.push({ code: s.code, text: s.text.slice(0, left) });
    left -= s.text.length;
  }
  return out;
}
