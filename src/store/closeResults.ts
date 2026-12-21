import { closeMatches, type CloseHit } from "./closeMatch.ts";
import { parseSearchQuery, searchHits, inScope, type Scope, type Result } from "./search.ts";
import type { NearPages } from "./nearIndex.ts";

export interface Run { text: string; mark: boolean }
/* `q`: the passage's own words, its link's highlight as an exact search
   finds it, `nth` its place among them on the page */
export interface CloseResult extends Result { q: string; runs: Run[] }
const SNIP = 30;
const exactOver = (hits: number[], len: number, h: CloseHit): boolean => hits.some((at) => at < h.end && at + len > h.at);
function runsOf(text: string, h: CloseHit): Run[] {
  const start = Math.max(0, h.at - SNIP), end = Math.min(text.length, h.end + SNIP), out: Run[] = [];
  if (start > 0) out.push({ text: "…", mark: false });
  let i = start;
  for (const [a, b] of h.marks) {
    if (a > i) out.push({ text: text.slice(i, a), mark: false });
    out.push({ text: text.slice(a, b), mark: true });
    i = b;
  }
  out.push({ text: text.slice(i, end) + (end < text.length ? "…" : ""), mark: false });
  return out.filter((r) => r.text);
}
function resultOf(near: NearPages, h: CloseHit): CloseResult {
  const r = near.rows[h.page], q = r.text.slice(h.at, h.end);
  const nth = searchHits(r.lower, parseSearchQuery(q)).filter((at) => at < h.at).length;
  const runs = runsOf(r.text, h);
  return { date: r.date, tag: r.tag, nth, snippet: runs.map((x) => x.text).join(""), q, runs };
}
/* in the pages' order, none where the query stands exactly */
export function closeResults(near: NearPages, query: string, scope: Scope): CloseResult[] {
  const p = parseSearchQuery(query);
  const exact = new Map<number, number[]>();
  const hitsOn = (page: number): number[] => exact.get(page) ?? exact.set(page, searchHits(near.rows[page].lower, p)).get(page)!;
  return closeMatches(near, query, (page) => inScope(near.rows[page], scope))
    .filter((h) => !exactOver(hitsOn(h.page), p.needle.length, h))
    .sort((a, b) => a.page - b.page || a.at - b.at)
    .map((h) => resultOf(near, h));
}
