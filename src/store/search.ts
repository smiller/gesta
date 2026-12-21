/* THE FOLD is 1:1 in code units, so offsets found on the folded string stay
   valid against the original: U+0130 İ — the one char whose toLowerCase
   expands — is pre-folded to I (pin: search.test › lower-cases, straightens
   curly apostrophes, stays 1:1 in code units). Every occurrence-counting
   site folds through searchFold, or their nth indices drift apart (pin:
   highlight.test › what selectionLink minted, findHit lands on) */
import { isDayKey, COMMONPLACE_KEY, tagParts } from "./keys.ts";

export function searchFold(s: string): string {
  return s.replace(/İ/g, "I").toLowerCase().replace(/[‘’]/g, "'");
}
export interface IndexRow { date: string; tag: string | null; text: string; lower: string }
export type Scope = { kind: "everything" } | { kind: "journalAndCommonplaces" } | { kind: "journal" } | { kind: "commonplaces" } | { kind: "book"; ns: string; book: string } | { kind: "shelf"; ns: string; shelf: string; books: ReadonlySet<string> };
export const SCOPE_EVERYTHING: Scope = Object.freeze({ kind: "everything" }) as Scope;
export const SCOPE_JOURNAL_AND_COMMONPLACES: Scope = Object.freeze({ kind: "journalAndCommonplaces" }) as Scope;
export const SCOPE_JOURNAL: Scope = Object.freeze({ kind: "journal" }) as Scope;
export const SCOPE_COMMONPLACES: Scope = Object.freeze({ kind: "commonplaces" }) as Scope;
export function bookScope(ns: string, book: string): Scope { return { kind: "book", ns, book }; }
/* a row's book: the same keyed namespace and the same root name — the
   parent's own body and every sub-entry share it, while "Sean" cannot
   swallow "Sean's Books". The namespace is half the question: a commonplace and
   a book may both be called "Shakespeare" (pin: search.test › a book scope
   carries its namespace) */
export function inBook(row: { date: string; tag: string | null }, ns: string, root: string): boolean {
  return row.date === ns && tagParts(row.tag || "").name === root;
}
type Row = { date: string; tag: string | null };
/* the ONE spelling of the filter; every kind a positive test, an unknown
   kind STATED false rather than reaching a test it does not own. The COMMONPLACES kind
   stays the commonplaces' alone: "Commonplaces" is a named surface, and a bookshelf reached
   through it would silently widen what that row promises (pin: search.test
   › the ONE filter) */
const IN_SCOPE: { [K in Scope["kind"]]: (row: Row, scope: Extract<Scope, { kind: K }>) => boolean } = {
  everything: () => true,
  journalAndCommonplaces: (row) => isDayKey(row.date) || row.date === COMMONPLACE_KEY,
  journal: (row) => isDayKey(row.date),
  commonplaces: (row) => row.date === COMMONPLACE_KEY,
  book: (row, scope) => inBook(row, scope.ns, scope.book),
  shelf: (row, scope) => row.date === scope.ns && scope.books.has(tagParts(row.tag || "").name),
};
export function inScope(row: Row, scope: Scope): boolean {
  if (!Object.hasOwn(IN_SCOPE, scope.kind)) return false;
  return (IN_SCOPE[scope.kind] as (row: Row, scope: Scope) => boolean)(row, scope);
}
export interface Query { needle: string; left: boolean; right: boolean }
/* substring by DEFAULT; an edge "_" requires a word boundary on that end,
   so "_sister_" is the whole word; a doubled edge underscore searches the
   literal one; an only-underscores query is a literal search (pin:
   search.test › substring by default) */
/* a footnote mark, a space and superscript digits after a word, dropped;
   "m²" stays (pin: highlight.test › a deep link whose passage carries its footnote marks) */
export function withoutNoteMarks(s: string): string {
  return s.replace(/(?<=\S) [⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, "");
}
export function parseSearchQuery(raw: string | null | undefined): Query {
  const t = withoutNoteMarks(raw || "").trim();
  const left = t.charAt(0) === "_";
  let core = left ? t.slice(1) : t;
  const right = core.length > 0 && core.charAt(core.length - 1) === "_";
  if (right) core = core.slice(0, -1);
  core = core.trim();
  if (!core) return { needle: searchFold(t), left: false, right: false };
  return { needle: searchFold(core), left, right };
}
/* the apostrophe at a word's edge is quote punctuation, not word glue (pin:
   search.test › letters and digits only) */
export function isWordChar(text: string, i: number): boolean {
  return /[\p{L}\p{N}]/u.test(text.charAt(i));
}
/* every occurrence as flat offsets, keeping the ones whose boundaries
   hold. Unbounded, the scan steps by the needle's length (the stride nth
   has always used); bounded, by 1, so a valid hit overlapping a rejected
   one is kept ("ana_" in "banana") (pin: search.test › boundaries, the
   stride, and the limit) */
const holds = (hay: string, at: number, q: Query): boolean =>
  (!q.left || !isWordChar(hay, at - 1)) && (!q.right || !isWordChar(hay, at + q.needle.length));
export function searchHits(hay: string, q: Query, limit?: number): number[] {
  const out: number[] = [];
  if (!q.needle) return out;
  const step = q.left || q.right ? 1 : q.needle.length;
  for (let at = hay.indexOf(q.needle); at !== -1; at = hay.indexOf(q.needle, at + step)) {
    if (!holds(hay, at, q)) continue;
    out.push(at);
    if (limit && out.length >= limit) break;
  }
  return out;
}
/* the words between `at` and `end` as a link highlights them, literally,
   and their place among the page's like stretches */
export function literalLink(r: Pick<IndexRow, "text" | "lower">, at: number, end: number): { q: string; nth: number } {
  const q = r.text.slice(at, end);
  return { q, nth: searchHits(r.lower, parseSearchQuery(q)).filter((x) => x < at).length };
}
/* an exact match's link: the query, or for one found by its word-edge
   markers the words as the page has them, a link's highlight being literal */
export function exactLink(rows: readonly IndexRow[], query: string): (r: Result) => { q: string; nth: number } {
  const p = parseSearchQuery(query);
  if (!p.left && !p.right) return (r) => ({ q: query, nth: r.nth });
  const byKey = new Map(rows.map((x) => [x.date + "\u0000" + x.tag, x]));
  return (r) => {
    const row = byKey.get(r.date + "\u0000" + r.tag);
    const at = row ? searchHits(row.lower, p, r.nth + 1)[r.nth] : undefined;
    return row && at !== undefined ? literalLink(row, at, at + p.needle.length) : { q: query, nth: r.nth };
  };
}
/* the most matches one query collects: a common word matches millions of
   times, a row each. Over a store of 20,598 entries in Helium a capped
   answer drew in 0.2 s at 200 rows, 0.65 s at 10,000 and 1.5 s at 20,000 */
export const SEARCH_CAP = 10_000;
export interface Result { date: string; tag: string | null; nth: number; snippet: string }
/* query in, matches out: one per occurrence with its index, so the jump
   lands on THAT occurrence; a snippet windowed 30 either side in the
   original case. ONE past the cap is collected, to tell "exactly the cap"
   from "more, clipped" (pin: search.test › the snippet elides on both
   sides, and the scan collects one past the cap) */
export function searchEntries(index: IndexRow[], query: string, scope: Scope): Result[] {
  const p = parseSearchQuery(query);
  const results: Result[] = [];
  if (!p.needle) return results;
  for (let i = 0; i < index.length && results.length <= SEARCH_CAP; i++) if (inScope(index[i], scope)) collect(results, index[i], p);
  return results;
}
function snippetAt(text: string, at: number, len: number): string {
  const start = Math.max(0, at - 30), end = Math.min(text.length, at + len + 30);
  return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
}
function collect(results: Result[], e: IndexRow, p: Query): void {
  const hits = searchHits(e.lower, p, SEARCH_CAP + 1 - results.length);
  for (let h = 0; h < hits.length && results.length <= SEARCH_CAP; h++) {
    results.push({ date: e.date, tag: e.tag, nth: h, snippet: snippetAt(e.text, hits[h], p.needle.length) });
  }
}
/* a snippet cut into plain and marked runs under the SAME parse the row
   was built under — best-effort at the "…" edges, cosmetic, never nth (pin:
   search.test › snippetRuns) */
export function snippetRuns(snippet: string, query: string): { text: string; mark: boolean }[] {
  const p = parseSearchQuery(query);
  if (!p.needle) return [{ text: snippet, mark: false }];
  const out: { text: string; mark: boolean }[] = [];
  let i = 0;
  for (const at of searchHits(searchFold(snippet), p)) {
    if (at < i) continue;
    if (at > i) out.push({ text: snippet.slice(i, at), mark: false });
    out.push({ text: snippet.slice(at, at + p.needle.length), mark: true });
    i = at + p.needle.length;
  }
  if (i < snippet.length) out.push({ text: snippet.slice(i), mark: false });
  return out;
}
