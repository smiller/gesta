/* QUOTATION MARKS TYPED THE WRONG WAY ROUND OR SET APART, the ones a
   single quotation's own rules do not reach: a double mark turned (*Unique!*“,
   ”You will not), a word quoted back to front (”comedy“member), a double
   mark set after its punctuation (me.  ”), a single mark run onto the
   punctuation before it (said.’*Ancient*, said,’ — even), and a plural's
   possessive set apart (Augustus ’ stepson). A spaced mark that could be
   either is left for a hand. Code is left. */
import { codeMask, NOT_PLURAL, type Fix } from "./quoteMarks.ts";

export type StrayKind = "dClosing" | "dOpening" | "dSpacedOpen" | "ditto" | "noStop" | "elision" | "swapped" | "dSpacedClose" | "sOpening" | "possessive" | "left";

const LETTER = /\p{L}/u;
/* what a closing mark may follow and come before */
const WORD_END = /[\p{L}\p{N}.,!?;:*_)\]]/u;
const AFTER_CLOSE = /^$|[\s.,;:!?)\]—–…]/;
const DASH = /[—–]/;

type Stray = Fix<StrayKind>;
/* `two`: sentences parted by two spaces, as the entry mostly does; `opened`:
   a double mark turned to an opening one, with no mark since on its line, so
   a mark run into the next word closes it (pin: strayMarks.test › a word between);
   `paired`: the marks a pair's opening one has answered for */
interface Scan { md: string; two: boolean; opened: boolean; paired: Set<number> }
/* `lead`: where the spaces before the mark begin, and what stands before them;
   `spaced`: whether there are any, on the mark's own line */
interface Mark { s: Scan; at: number; before: string; after: string; lead: { from: number; ch: string }; spaced: boolean; next: string }
/* the fixes a rule makes, null where it has no say */
type Rule = (m: Mark) => Stray[] | null;

const range = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);
const one = (at: number, kind: StrayKind, ch: string, del: number[] = []): Stray[] => [{ at, kind, ch, del }];
const firstSay = (rules: Rule[], m: Mark): Stray[] => { for (const rule of rules) { const say = rule(m); if (say) return say; } return []; };
function leadTo(md: string, at: number): Mark["lead"] {
  let j = at;
  while (md[j - 1] === " " || md[j - 1] === "\t") j--;
  return { from: j, ch: md[j - 1] ?? "\n" };
}
function markAt(s: Scan, at: number): Mark {
  const lead = leadTo(s.md, at);
  return { s, at, before: s.md[at - 1] ?? "\n", after: s.md[at + 1] ?? "", lead, spaced: lead.from < at && lead.ch !== "\n", next: s.md.slice(at + 1) };
}
const lineBefore = (m: Mark): string => m.s.md.slice(m.s.md.lastIndexOf("\n", m.at - 1) + 1, m.at);

const OPENING: Rule[] = [
  /* “ ‘One law (pin: strayMarks.test › an opening double mark set apart) */
  (m) => { const inner = /^[ \u00a0]+(?=‘)/.exec(m.next); return inner && one(m.at, "dSpacedOpen", "“", range(m.at + 1, m.at + 1 + inner[0].length)); },
  (m) => (WORD_END.test(m.before) ? null : []),
  (m) => (AFTER_CLOSE.test(m.after) ? one(m.at, "dClosing", "”") : null),
  (m) => (m.s.opened && LETTER.test(m.after) ? one(m.at, "swapped", "” ") : null),
];

/* before a word, or before italics opening on one; a mark before
   italics closing is their closing one (pin: strayMarks.test › a closing double mark after a space) */
const startsWord = (m: Mark): boolean => (/\s/.test(m.before) || DASH.test(m.before)) && /^[*_]*\p{L}/u.test(m.next.slice(0, 3));
/* Allingham's dropped h, “— ’e was” (pin: strayMarks.test › a closing double mark after a dash and a space) */
const dropsLetter = (m: Mark): boolean => m.lead.from < m.at && DASH.test(m.lead.ch) && /\p{Ll}/u.test(m.after);
/* ” All A is B ” — a spaced pair around words on one line (pin: strayMarks.test › a pair of spaced closing) */
function spacedPair(m: Mark): Stray[] | null {
  const pair = /^( +)([^“”\n]*?\S)( +)”(?=[\s.,;:!?)]|$)/u.exec(m.next);
  if (!pair || !LETTER.test(pair[2][0])) return null;
  const inside = m.at + 1 + pair[1].length, close = inside + pair[2].length + pair[3].length;
  m.s.paired.add(close);
  return [...one(m.at, "dOpening", "“", range(m.at + 1, inside)), ...one(close, "dSpacedClose", "”", range(close - pair[3].length, close))];
}
/* after a single closing mark, the next sentence may follow (pin: strayMarks.test › a closing double mark set after punctuation) */
const closesSpeech = (ch: string, rest: string): boolean =>
  /[.,!?;:’]/.test(ch) && (/^\s*\]?\s*$/.test(rest) || /^ \p{Ll}/u.test(rest) || (ch === "’" && /^(\s|\]|$)/.test(rest)));
const CLOSING: Rule[] = [
  (m) => (m.s.paired.has(m.at) ? [] : null),
  /* a list's ditto, “Jan. 7 / ” 14” (pin: strayMarks.test › a ditto mark opening) */
  (m) => (/^(?:> ?)*$/.test(lineBefore(m)) && /^ \d/.test(m.next) ? one(m.at, "ditto", "•") : null),
  /* a timetable's column with no time (pin: strayMarks.test › a spaced double mark between two times) */
  (m) => (/\d(?: [ap]\.m\.)? $/.test(lineBefore(m)) && /^ \d/.test(m.next) ? one(m.at, "noStop", "—") : null),
  (m) => (m.spaced ? spacedPair(m) : []),
  (m) => (closesSpeech(m.lead.ch, m.next.split("\n", 1)[0]) ? one(m.at, "dSpacedClose", "”", range(m.lead.from, m.at)) : one(m.at, "left", "”")),
];
function closing(m: Mark): Stray[] {
  m.s.opened = startsWord(m) && !dropsLetter(m);
  if (m.s.opened) return one(m.at, "dOpening", "“");
  return startsWord(m) ? one(m.at, "elision", "’") : firstSay(CLOSING, m);
}

function singleOpen({ s: { md }, at }: Mark): boolean {
  let open = false;
  for (let j = md.lastIndexOf("\n", at - 1) + 1; j < at; j++) {
    if (md[j] === "‘") open = true;
    else if (md[j] === "’" && !LETTER.test(md[j + 1] ?? "")) open = false;
  }
  return open;
}
/* run onto the punctuation before italics: the opening of a speech (pin: strayMarks.test › a single mark run onto punctuation) */
const opensSpeech = (m: Mark): boolean =>
  /[.!?,;:]/.test(m.before) && /\S/.test(m.s.md[m.at - 2] ?? "") && /[*_]/.test(m.after) && LETTER.test(m.next[1] ?? "");
const setApart = (m: Mark): boolean => m.lead.from < m.at && /^ \p{Ll}/u.test(m.next.slice(0, 2));
function possessive(m: Mark): Stray[] | null {
  const word = /\p{L}*$/u.exec(m.s.md.slice(Math.max(0, m.lead.from - 20), m.lead.from))![0].toLowerCase();
  return word.endsWith("s") && !NOT_PLURAL.has(word) ? one(m.at, "possessive", "’", range(m.lead.from, m.at)) : null;
}
const SINGLE: Rule[] = [
  /* a single quotation open on its line: the mark is its closing one
     (pin: strayMarks.test › a single mark run onto a comma) */
  (m) => (singleOpen(m) ? [] : null),
  (m) => (opensSpeech(m) ? one(m.at, "sOpening", (/[.!?]/.test(m.before) && m.s.two ? "  " : " ") + "‘") : null),
  (m) => (m.before === "," && m.next.startsWith(" — ") ? one(m.at, "sOpening", " ‘", [m.at + 1]) : null),
  (m) => (setApart(m) ? possessive(m) : null),
];

function fixesAt(ch: string, m: Mark): Stray[] {
  if (ch === "”") return closing(m);
  const out = firstSay(ch === "“" ? OPENING : SINGLE, m);
  m.s.opened = false;
  return out;
}
export function strayMarks(md: string): Stray[] {
  const fixes: Stray[] = [], code = codeMask(md);
  const two = (md.match(/[.!?] {2}\S/g) ?? []).length > (md.match(/[.!?] \S/g) ?? []).length;
  const s: Scan = { md, two, opened: false, paired: new Set() };
  for (const m of md.matchAll(/“|”|’|\n/g)) {
    if (m[0] === "\n") s.opened = false;
    else if (!code[m.index]) fixes.push(...fixesAt(m[0], markAt(s, m.index)));
  }
  return fixes;
}
