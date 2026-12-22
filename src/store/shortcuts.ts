import { LINE_BREAK_RE } from "../model/grammar.ts";

export interface Shortcut { code: string; expansion: string }
/* duplicate codes are BOTH kept in file order: the highlighted row is the
   one inserted, so no winner is chosen (pin: shortcuts.test ›
   parseShortcuts: one row per line, split on the FIRST colon) */
export function parseShortcuts(text: string | null | undefined): Shortcut[] {
  const out: Shortcut[] = [];
  for (const line of (text || "").replace(LINE_BREAK_RE, "\n").split("\n")) {
    const t = line.trim();
    if (!t || t.charAt(0) === "#") continue;
    const i = line.indexOf(":");
    if (i < 0) continue;
    const code = line.slice(0, i).trim();
    if (!code) continue;
    out.push({ code, expansion: line.slice(i + 1).replace(/^ /, "") });
  }
  return out;
}
export function filterShortcuts(list: Shortcut[], query: string): Shortcut[] {
  if (!query) return list;
  return list.filter((s) => s.code.indexOf(query) === 0);
}
/* one list edited in two tabs: the lines typed here, with what the other tab
   changed since `base`, the text both began from. A line both changed stands
   twice, as neither can be known to be the one meant */
export interface Edited { base: string; here: string; there: string }
const linesOf = (text: string): string[] => text.replace(LINE_BREAK_RE, "\n").split("\n");
export function combinedLines({ base, here, there }: Edited): string {
  const was = new Set(linesOf(base)), theirs = linesOf(there), stands = new Set(theirs);
  const out = linesOf(here).filter((l) => !l.trim() || !was.has(l) || stands.has(l));
  let at = 0;
  for (const line of theirs) {
    const i = out.indexOf(line);
    if (i >= 0) { at = line.trim() ? i + 1 : at; continue; }
    if (line.trim() && !was.has(line)) out.splice(at++, 0, line);
  }
  return out.join("\n");
}
