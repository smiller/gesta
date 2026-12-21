import { searchFold } from "./search.ts";

/* an inner apostrophe joins a word ("strain'd"), and is dropped when words
   are compared, so "strain'd" is "strained" */
export const WORD = /[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu;
export interface Word { w: string; s: string }
export interface Tok extends Word { at: number; end: number }
const bare = (w: string): string => w.replace(/'/g, "");
/* the old spellings as one: u, v and w; i, j and y; e anywhere; a doubled letter */
export const skeleton = (w: string): string => bare(w).replace(/[vw]/g, "u").replace(/[jy]/g, "i").replace(/e/g, "").replace(/(.)\1/g, "$1");
const AS: Record<string, string> = { u: "[uvw]", i: "[ijy]" };
/* every spelling of a skeleton: each letter doubled or not, an e or an apostrophe anywhere */
export const spellingsOf = (s: string): RegExp =>
  new RegExp("(?<![\\p{L}\\p{N}'])e*" + [...s].map((c) => (AS[c] ?? c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) + "+['e]*").join("") + "(?![\\p{L}\\p{N}])", "gu");
export const wordOf = (w: string): Word => ({ w: bare(w), s: skeleton(w) });
export const queryWords = (query: string): Word[] => [...searchFold(query).matchAll(WORD)].map((m) => wordOf(m[0]));
export function tokensIn(lower: string, from: number, to: number): Tok[] {
  const out: Tok[] = [];
  for (const m of lower.slice(from, to).matchAll(WORD)) {
    const at = from + m.index!;
    out.push({ ...wordOf(m[0]), at, end: at + m[0].length });
  }
  return out;
}
/* one letter added, dropped or changed */
export function oneEdit(a: string, b: string): boolean {
  if (a.length < b.length) return oneEdit(b, a);
  if (a.length - b.length > 1) return false;
  let i = 0;
  while (i < b.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(a.length === b.length ? i + 1 : i);
}
/* a word of five letters or more may differ by one, a shorter one only by spelling */
export const sameWord = (q: Word, t: Word): boolean => q.w === t.w || q.s === t.s || (q.w.length >= 5 && oneEdit(q.w, t.w));
/* a compound split or hyphenated in the text, against the query's one word */
export const joined = (a: Tok, b: Tok): Word => wordOf(a.w + b.w);
