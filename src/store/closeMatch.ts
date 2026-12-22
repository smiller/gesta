/* A CLOSE MATCH: the query's words in order with other punctuation, old
   spellings, a letter changed or words left out. Measured over 4,005
   quotations drawn from the backup, the matches judged by hand: at a
   coverage of 0.8 or more 20 of 20 were real, 0.75 to 0.8 9 of 10, below
   that about half; over those queries median 35.8 ms, p95 191 ms, max
   770 ms under node */
import { queryWords, tokensIn, sameWord, joined, spellingsOf, type Word, type Tok } from "./closeWords.ts";
import { INDEXED_LETTERS, type NearPages } from "./nearIndex.ts";

export const CLOSE_MIN_WORDS = 3;
const COVER = 0.75;
/* the most text words skipped between two runs of the query's words */
const SKIP = 40;
/* how far from a run a rare word still counts */
const NEAR = 8;
const RUN = 3;
/* a query whose rarest word is on more pages than this share finds nothing:
   its candidates ran to thousands; a small store reads its pages all the same */
const GATE = 0.05, GATE_FLOOR = 20;
const gateOf = (near: NearPages): number => Math.max(GATE_FLOOR, near.rows.length * GATE);
const PROBES = 8, ANCHORS = 4;

export interface CloseHit { page: number; at: number; end: number; cover: number; marks: [number, number][] }
export const closeAsked = (query: string): boolean => queryWords(query).length >= CLOSE_MIN_WORDS;

interface Probe { s: string; df: number; spelled: string[]; spellings?: RegExp }
function probesOf(q: Word[], near: NearPages): Probe[] {
  const by = new Map<string, Probe>();
  for (const w of q) {
    if (w.w.length < INDEXED_LETTERS) continue;
    const p = by.get(w.s) ?? { s: w.s, df: near.df(w.s), spelled: [] };
    if (!p.spelled.includes(w.w)) p.spelled.push(w.w);
    by.set(w.s, p);
  }
  return [...by.values()].sort((a, b) => a.df - b.df).slice(0, PROBES);
}
/* the pages holding one of the rarest words and half the words probed: a
   variant spelling may hide the rest */
function candidates(probes: Probe[], near: NearPages, keep: (page: number) => boolean): number[] {
  const present = probes.filter((p) => p.df > 0), gate = gateOf(near);
  if (!present.length || present[0].df > gate) return [];
  const need = Math.max(1, Math.ceil(probes.length / 2));
  const pages = new Set(present.filter((p) => p.df <= gate).slice(0, ANCHORS).flatMap((p) => near.pagesWith(p.s)));
  return [...pages].filter((page) => keep(page) && present.filter((p) => near.holds(p.s, page)).length >= need).sort((a, b) => a - b);
}
const wordAt = (lower: string, at: number, len: number): boolean => !/[\p{L}\p{N}']/u.test(lower[at - 1] ?? "") && !/[\p{L}\p{N}']/u.test(lower[at + len] ?? "");
function spelledAt(lower: string, w: string): number[] {
  const out: number[] = [];
  for (let at = lower.indexOf(w); at !== -1; at = lower.indexOf(w, at + w.length)) if (wordAt(lower, at, w.length)) out.push(at);
  return out;
}
/* where an anchor stands: as the query spells it, or failing that by any
   spelling of its skeleton, the slower read */
function placesOf(lower: string, anchor: Probe): number[] {
  const out = anchor.spelled.flatMap((w) => spelledAt(lower, w));
  if (out.length) return out;
  return [...lower.matchAll(anchor.spellings ??= spellingsOf(anchor.s))].map((m) => m.index!);
}
const wordStart = (lower: string, at: number): number => { while (at > 0 && /[\p{L}\p{N}']/u.test(lower[at - 1])) at--; return at; };
function windowsOf(lower: string, places: number[], reach: number): Tok[][] {
  const spans = places.map((at) => [Math.max(0, at - reach), Math.min(lower.length, at + reach)]).sort((a, b) => a[0] - b[0]);
  const merged: number[][] = [];
  for (const sp of spans) {
    const last = merged[merged.length - 1];
    if (last && sp[0] <= last[1]) last[1] = Math.max(last[1], sp[1]); else merged.push(sp);
  }
  return merged.map(([a, b]) => tokensIn(lower, wordStart(lower, a), b));
}

interface Run { qi: number; qlen: number; tj: number; len: number }
/* a run's next word: the text's own, or two of its words joined */
function nextMatch(w: Word, toks: Tok[], b: number): number {
  if (sameWord(w, toks[b])) return 1;
  return b + 1 < toks.length && sameWord(w, joined(toks[b], toks[b + 1])) ? 2 : 0;
}
function extended(q: Word[], toks: Tok[], qi: number, tj: number): Run {
  let a = qi + RUN, b = tj + RUN;
  for (let step = 1; step && a < q.length && b < toks.length; ) {
    step = nextMatch(q[a], toks, b);
    if (step) { a++; b += step; }
  }
  return { qi, qlen: a - qi, tj, len: b - tj };
}
const seeds = (q: Word[], toks: Tok[], qi: number, tj: number): boolean => {
  for (let k = 1; k < RUN; k++) if (q[qi + k]?.s !== toks[tj + k]?.s) return false;
  return true;
};
const inRun = (runs: Run[], qi: number, tj: number): boolean => runs.some((r) => r.tj - r.qi === tj - qi && tj >= r.tj && tj < r.tj + r.len);
/* every stretch of three or more of the query's words in order, the first three the same by spelling */
function runsIn(q: Word[], toks: Tok[]): Run[] {
  const at = new Map<string, number[]>();
  q.forEach((w, i) => at.set(w.s, [...(at.get(w.s) ?? []), i]));
  const runs: Run[] = [];
  for (let tj = 0; tj + RUN <= toks.length; tj++) {
    for (const qi of at.get(toks[tj].s) ?? []) if (seeds(q, toks, qi, tj) && !inRun(runs, qi, tj)) runs.push(extended(q, toks, qi, tj));
  }
  return runs.sort((x, y) => x.tj - y.tj);
}
/* the query words a run adds past an earlier one, two runs sharing a word counting it once */
const added = (y: Run, x: Run): number => x.qi + x.qlen - Math.max(x.qi, y.qi + y.qlen);
const follows = (y: Run, x: Run): boolean => x.qi > y.qi && added(y, x) > 0 && y.tj + y.len <= x.tj && x.tj - (y.tj + y.len) <= SKIP;
/* the best chain of runs ending at each: the query and the text both moving on */
function chained(runs: Run[]): { cover: number; prev: number }[] {
  const best = runs.map((r) => ({ cover: r.qlen, prev: -1 }));
  for (let x = 0; x < runs.length; x++) {
    for (let y = 0; y < x; y++) {
      const cover = best[y].cover + added(runs[y], runs[x]);
      if (cover > best[x].cover && follows(runs[y], runs[x])) best[x] = { cover, prev: y };
    }
  }
  return best;
}
const chainOf = (best: { prev: number }[], end: number): number[] => { const c: number[] = []; for (let x = end; x !== -1; x = best[x].prev) c.unshift(x); return c; };

interface Window { q: Word[]; toks: Tok[]; near: NearPages }
const rareWord = (w: Window, i: number): boolean => w.q[i].w.length >= INDEXED_LETTERS && w.near.rare(w.q[i].s);
/* a rare query word left out of the runs counts where it stands near them:
   the text words it stands as, one or two */
function rareNear(w: Window, covered: Set<number>, from: number, to: number): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < w.q.length; i++) {
    if (covered.has(i) || !rareWord(w, i)) continue;
    const j = nearWord(w, i, from, to);
    if (j) out.push(j);
  }
  return out;
}
function nearWord(w: Window, i: number, from: number, to: number): number[] | null {
  for (let j = Math.max(0, from - NEAR); j < Math.min(w.toks.length, to + NEAR); j++) {
    const n = nextMatch(w.q[i], w.toks, j);
    if (n) return n === 2 ? [j, j + 1] : [j];
  }
  return null;
}
function hitOf(w: Window, runs: Run[], chain: number[]): Omit<CloseHit, "page"> | null {
  const covered = new Set<number>(), marks = new Set<number>();
  for (const r of chain.map((c) => runs[c])) {
    for (let k = 0; k < r.qlen; k++) covered.add(r.qi + k);
    for (let k = 0; k < r.len; k++) marks.add(r.tj + k);
  }
  const last = runs[chain[chain.length - 1]];
  const near = rareNear(w, covered, runs[chain[0]].tj, last.tj + last.len);
  const cover = (covered.size + near.length) / w.q.length;
  if (cover < COVER) return null;
  for (const j of near.flat()) marks.add(j);
  const at = [...marks].sort((a, b) => a - b);
  return { at: w.toks[at[0]].at, end: w.toks[at[at.length - 1]].end, cover, marks: at.map((j) => [w.toks[j].at, w.toks[j].end]) };
}
type Stretch = Pick<CloseHit, "at" | "end">;
const overlap = (a: Stretch, b: Stretch): boolean => a.at < b.end && a.end > b.at;
/* every chain covering enough, the best first, one to a stretch of text */
function hitsIn(w: Window): Omit<CloseHit, "page">[] {
  const runs = runsIn(w.q, w.toks), best = chained(runs), out: Omit<CloseHit, "page">[] = [];
  const ends = best.map((b, x) => ({ cover: b.cover, x })).sort((a, b) => b.cover - a.cover);
  for (const e of ends) {
    const h = hitOf(w, runs, chainOf(best, e.x));
    if (h && !out.some((o) => overlap(h, o))) out.push(h);
  }
  return out.sort((a, b) => a.at - b.at);
}
/* `keep`: whether a page is searched at all, the scope's say */
export function closeMatches(near: NearPages, query: string, keep: (page: number) => boolean = () => true): CloseHit[] {
  const q = queryWords(query);
  if (q.length < CLOSE_MIN_WORDS) return [];
  const probes = probesOf(q, near), anchors = probes.filter((p) => p.df > 0 && p.df <= gateOf(near)).slice(0, ANCHORS);
  const reach = (q.length + SKIP + NEAR) * 10, out: CloseHit[] = [];
  for (const page of candidates(probes, near, keep)) {
    const lower = near.rows[page].lower;
    const places = anchors.filter((a) => near.holds(a.s, page)).flatMap((a) => placesOf(lower, a));
    for (const toks of windowsOf(lower, places, reach)) for (const h of hitsIn({ q, toks, near })) out.push({ page, ...h });
  }
  return out;
}
