import { closeMatches, type CloseHit } from "./closeMatch.ts";
import { parseSearchQuery, searchHits, inScope, literalLink, runsAround, type Scope, type Result } from "./search.ts";
import type { NearPages } from "./nearIndex.ts";

const exactOver = (hits: number[], len: number, h: CloseHit): boolean => hits.some((at) => at < h.end && at + len > h.at);
function resultOf(near: NearPages, h: CloseHit): Result {
  const r = near.rows[h.page];
  return { date: r.date, tag: r.tag, at: h.at, ...literalLink(r, h.at, h.end), runs: runsAround(r.text, h.at, h.end, h.marks) };
}
/* in the pages' order, none where the query stands exactly */
export function closeResults(near: NearPages, query: string, scope: Scope): Result[] {
  const p = parseSearchQuery(query);
  const exact = new Map<number, number[]>();
  const hitsOn = (page: number): number[] => exact.get(page) ?? exact.set(page, searchHits(near.rows[page].lower, p)).get(page)!;
  return closeMatches(near, query, (page) => inScope(near.rows[page], scope))
    .filter((h) => !exactOver(hitsOn(h.page), p.needle.length, h))
    .sort((a, b) => a.page - b.page || a.at - b.at)
    .map((h) => resultOf(near, h));
}
