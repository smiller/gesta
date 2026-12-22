/* A line number names a LIST of places, every verse block counting from 1,
   so Enter cycles — first match, next match, wrap — and says which block it
   landed in when the number is in more than one (pin: goto.test › says where
   it landed only); a leaf is unique in the entry, so a page number
   names one place. THE WORDS FOLLOW THE FORM: "line" and "verse block" for verse,
   "sentence" and "prose block" for prose, and in a prosimetrum the
   ordinal counts every numbered block, form-neutral. The refusals name
   what is there: one block its range (a block may start above 1),
   several numbered straight on their last line, several repeating a number
   the longest, a number below the first named back; a leaf is
   named, never counted (leaves are neither contiguous nor 1-based) (pin:
   goto.test › name the range of one block, the longest of several). THE BOX
   KEEPS WHAT WAS TYPED, and Enter says what is wrong with it. */
import type { Node } from "prosemirror-model";
import { lineUnits, blocksOf, paintsLines, blockUnits, paragraphAt, type Unit } from "./numbering.ts";
import { schema } from "../model/schema.ts";
import { hasPages, pages, type Page } from "./pages.ts";
import { PAGE_ONE, PAGE_ARABIC, PAGE_CHARS_RE } from "../model/grammar.ts";
import { stephanusPage, askedStephanus, askedSection, sectionSpans, runOf, runName, aloneKind, type StephanusSought, type AloneKind } from "../model/pageLabels.ts";
import type { Conventions } from "../store/conventions.ts";
import { said, type Said } from "../model/alertText.ts";
type Asked = Pick<Conventions, "byBookChapterAndParagraph" | "byChapterAndVerse" | "proseByParagraphVerseByLine">;

const N = schema.nodes;
export type AskKind = "none" | "line" | "page" | "both" | "stanza";
const prose = (block: Unit[]): boolean => block[0].kind === "sentence";
const unitNoun = (block: Unit[]): string => prose(block) ? "sentence" : "line";
const formNoun = (block: Unit[]): string => prose(block) ? "prose block" : "verse block";
/* what this entry can be asked for: the line box answers for sentences
   too, though a prose book paints nothing */
function askKind(doc: Node): AskKind {
  if (hasStanzas(doc)) return "stanza";
  const lines = paintsLines(doc) || blocksOf(lineUnits(doc, 0)).length > 0;
  return lines ? (hasPages(doc) ? "both" : "line") : hasPages(doc) ? "page" : "none";
}
interface Hit { pos: number; nth: number; block: Unit[]; skipped?: boolean }
/* a skipped line number lands where the line would stand, on the line after
   the gap, or before it where the gap ends its block (pin: goto.test › a
   skipped line number) */
/* a block numbered on both sides is asked by the right column's numbers,
   the translation being what it is read for; a plain block on the same page
   by its own (pin: goto.test › a page of blocks numbered on both sides) */
function askedUnits(doc: Node): Unit[] {
  const out: Unit[] = [];
  doc.forEach((block, pos) => { out.push(...blockUnits(block, pos, 0, block.attrs.facing != null ? "right" : "left")); });
  return out;
}
/* what the box's words name beyond a number: a lettered line, only on a page
   that has one, so a half-line's `50b` is no ask on Beowulf (pin: goto.test ›
   a box takes a label only) */
function askedLabel(doc: Node, ask: string): string | null {
  const a = ask.trim().toLowerCase();
  return /^(?:\d+[a-z]|\[\d+\])$/.test(a) && askedUnits(doc).some((u) => u.label) ? a : null;
}
const answers = (u: Unit, n: number | string): boolean => (typeof n === "string" ? u.label === n : u.line === n && !u.label);
function blockHits(rows: Unit[], i: number, n: number | string): Hit[] {
  const lines = rows.filter((u) => !u.rest && !u.skip), out: Hit[] = [];
  for (const u of rows) {
    if (u.rest || !answers(u, n)) continue;
    const at = u.skip ? lines.find((v) => v.pos > u.pos) ?? lines[lines.length - 1] : u;
    if (at) out.push({ pos: at.pos, nth: i + 1, block: rows, skipped: u.skip });
  }
  return out;
}
interface LineHits { hits: Hit[]; blocks: Unit[][] }
function lineHits(doc: Node, n: number | string, verseOnly = false): LineHits {
  const blocks = blocksOf(askedUnits(doc)).filter((b) => !verseOnly || !prose(b));
  const hits = blocks.flatMap((rows, i) => blockHits(rows, i, n));
  /* a block opening part-way along a line holds that line's rest: the line is
     where it begins, unless the page has only the rest (pin: goto.test › a
     line a block opens part-way along) */
  const begun = hits.filter((h) => doc.nodeAt(h.pos)!.attrs.kind !== "cont");
  return { hits: begun.length ? begun : hits, blocks };
}
const repeatsANumber = (blocks: Unit[][]): boolean => {
  const seen = new Set<number | string>();
  return blocks.some((rows) => {
    const own = new Set(rows.filter((u) => u.node.attrs.kind !== "cont").map((u) => u.label ?? u.line));
    const repeats = [...own].some((line) => seen.has(line));
    own.forEach((line) => seen.add(line));
    return repeats;
  });
};
/* a line printed moved under its old number does not end the count (pin:
   goto.test › is no number repeated) */
function inPlace(rows: Unit[]): Unit[] {
  const own = rows.filter((u) => !u.label?.startsWith("["));
  return own.length ? own : rows;
}
interface Longest { longest: number; block: Unit[]; lowest: number }
function longestBlock(blocks: Unit[][]): Longest | null {
  let best: Longest | null = null;
  for (const rows of blocks) {
    const own = inPlace(rows), last = own.at(-1)!.line;
    if (last > (best?.longest ?? 0)) best = { longest: last, block: own, lowest: own[0].line };
  }
  return best;
}
const askedNumber = (n: number | string): number => (typeof n === "number" ? n : parseInt(n.replace("[", ""), 10));
/* the last line says why only a number past it is not there (pin: goto.test ›
   on a page of several blocks) */
function severalRefusal(blocks: Unit[][], n: number | string, l: Longest, noun?: string): Said {
  const unit = noun ?? unitNoun(l.block), lastName = l.block.at(-1)!.label ?? l.longest;
  if (askedNumber(n) < l.longest) return said("noUnit", { unit, n });
  if (!repeatsANumber(blocks)) return said("noUnitLast", { unit, n, last: lastName });
  return said("noUnitLongest", { unit, n, form: noun ? "block" : formNoun(l.block), ends: l.lowest > 1, last: lastName });
}
function lineRefusal(blocks: Unit[][], n: number | string, noun?: string): Said {
  const l = longestBlock(blocks);
  if (typeof n === "number" && n < 1) return said("noUnitHere", { unit: noun ?? (l ? unitNoun(l.block) : "line"), n });
  if (!l) return said("noNumbered", { unit: noun ?? "line" });
  if (blocks.length > 1) return severalRefusal(blocks, n, l, noun);
  const unit = noun ?? unitNoun(l.block);
  const firstName = l.block[0].label ?? l.lowest, lastName = l.block.at(-1)!.label ?? l.longest;
  return firstName === lastName ? said("onlyUnit", { unit, last: lastName }) : said("unitsRange", { unit, first: firstName, last: lastName });
}
/* a paragraph names one place, its first sentence, though a chapter may turn
   inside it (pin: goto.test › a work by book, chapter, and paragraph) */
function paragraphHit(doc: Node, n: number): { pos: number } | Said {
  let hit: number | null = null, low = Infinity, high = -Infinity;
  doc.forEach((block, blockPos) => {
    if (block.type !== N.prose) return;
    block.forEach((row, offset) => {
      if (row.type !== N.pair) return;
      const pos = blockPos + 1 + offset, para = paragraphAt(block, blockPos, pos);
      low = Math.min(low, para); high = Math.max(high, para);
      if (para === n && hit === null) hit = pos;
    });
  });
  if (hit !== null) return { pos: hit };
  return high === -Infinity ? said("nothingNumbered", { what: "paragraph" }) : said("noParagraph", { n, low, high });
}
function nextHit(hits: Hit[], standing: number | null, sameAsk: boolean): Hit {
  const was = standing === null ? -1 : hits.findIndex((h) => h.pos === standing);
  return hits[sameAsk && was !== -1 ? (was + 1) % hits.length : 0];
}
/* the ordinal is said only where the number names several places: a page of
   many blocks numbered straight on has one place for each (pin: goto.test ›
   says nothing of the blocks) */
function landingWord(hit: Hit, { hits, blocks }: LineHits, n: number | string, noun?: string): Said | null {
  const several = hits.length > 1;
  if (hit.skipped) return said("omitted", { unit: noun ?? "line", n, ...(several ? { of: { form: noun ? "block" : formNoun(hit.block), nth: hit.nth, of: blocks.length } } : {}) });
  if (!several) return null;
  const oneForm = !noun && blocks.every((rows) => prose(rows) === prose(hit.block));
  return said("unitAt", { unit: noun ?? unitNoun(hit.block), n, of: { form: oneForm ? formNoun(hit.block) : "block", nth: hit.nth, of: blocks.length } });
}
function pageHit(doc: Node, tok: string): { pos: number } | null {
  const want = tok.toLowerCase();
  const leaf = pages(doc).find((l) => l.label.toLowerCase() === want);
  return leaf ? { pos: leaf.pos } : null;
}
function pageRefusal(doc: Node, tok: string): Said {
  return !pages(doc).length ? said("noPageNumbers") : said("noPage", { page: tok });
}
function askCheck(ask: string, kind: "line" | "page", lineNoun = "line"): Said | null {
  const a = ask.trim();
  const noun = kind === "page" ? "page" : lineNoun;
  if (!a) return said("typeNumber", { noun });
  const ok = kind === "page" ? PAGE_ONE.test(a) : PAGE_ARABIC.test(a);
  if (ok) return null;
  return kind === "page" && PAGE_CHARS_RE.test(a) ? said("romanOrArabic") : said("notANumber", { typed: a, noun });
}

/* AN ENTRY HOLDING PASSAGES ASKS FOR NOTHING ELSE: its one box takes a page
   alone too, landing on the page's first passage (pin: goto.test › an entry
   holding passages asks for one in a single box) (pin: goto.test › a passage
   lands on its label) */
const stephanusOf = (doc: Node): Page[] => pages(doc).filter((l) => l.kind === "stephanus");
const runs = (list: Page[]): string => runName(runOf(list[0].label, list[list.length - 1].label));
const finds = (ask: StephanusSought, label: string): boolean => (ask.kind === "number" ? label === ask.asked : stephanusPage(label) === ask.page);
function stephanusRefusal(all: Page[], ask: StephanusSought): Said {
  const onPage = all.filter((l) => stephanusPage(l.label) === ask.page);
  return onPage.length ? said("noPassage", { passage: ask.asked, page: ask.page, runs: runs(onPage) }) : said("noPassageHere", { passage: ask.asked, runs: runs(all) });
}
function stephanusAnswer(doc: Node, typed: string, standing: Standing): Answer {
  const ask = askedStephanus(typed);
  if (ask.kind === "nothing") return refused(said("typeNumber", { noun: "passage" }));
  if (ask.kind === "notANumber") return refused(said("notANumber", { typed: ask.typed, noun: "passage" }));
  const all = stephanusOf(doc);
  const hit = all.find((l) => finds(ask, l.label));
  return hit ? placed({ pos: hit.pos }, standing) : refused(stephanusRefusal(all, ask));
}

/* an entry holding sections asks for nothing else (pin: goto.test › an entry
   holding sections asks for one in a single box) */
const sectionsOf = (doc: Node): Page[] => pages(doc).filter((l) => l.kind === "section");
function sectionAnswer(doc: Node, typed: string, standing: Standing): Answer {
  const ask = askedSection(typed);
  if (ask.kind === "nothing") return refused(said("typeNumber", { noun: "section" }));
  if (ask.kind === "notANumber") return refused(said("notANumber", { typed: ask.typed, noun: "section" }));
  const all = sectionsOf(doc);
  const hit = all.find((l) => l.label === ask.label);
  return hit ? placed({ pos: hit.pos }, standing) : refused(said("noSection", { section: ask.asked, runs: sectionSpans(all.map((l) => l.label)) }));
}

const aloneOf = (doc: Node) => aloneKind(pages(doc).map((l) => l.label));
const ALONE_ANSWERS: Record<AloneKind, (doc: Node, typed: string, standing: Standing) => Answer> = { stephanus: stephanusAnswer, section: sectionAnswer };

/* a stanza ask is `N` (stanza N, at its first line) or `N.M` (its line M).
   A stanza number names one place — the stanzas are numbered in the text,
   each once — so there is nothing to cycle (pin: goto.test › a stanza
   lands on its first line) */
function stanzaAskCheck(ask: string): Said | null {
  const a = ask.trim();
  if (!a) return said("typeStanzaOrLine");
  return /^\d+(?:\.\d+)?$/.test(a) ? null : said("notStanzaOrLine", { typed: a });
}
/* the page, not its work: a plain verse entry beside stanza entries (the
   commendatory verses) has none (pin: goto.test › a page holding a
   top-level stanza asks by stanza) */
function hasStanzas(doc: Node): boolean {
  let yes = false;
  doc.forEach((block) => { if (block.attrs.stanza != null) yes = true; });
  return yes;
}
interface Found { node: Node; pos: number }
function findStanza(doc: Node, s: number): { last: number; found: Found | null } {
  let last = 0, found: Found | null = null;
  doc.forEach((block, pos) => {
    const n = block.attrs.stanza as number | null | undefined;
    if (n == null) return;
    last = Math.max(last, n);
    if (n === s && !found) found = { node: block, pos };
  });
  return { last, found: found as Found | null };
}
function stanzaLine(found: Found, s: number, l: number | undefined): { pos: number } | Said {
  const lines = blockUnits(found.node, found.pos, 0).filter((u) => u.line && !u.rest && !u.skip);
  const want = l === undefined ? lines[0] : lines.find((u) => u.line === l);
  return want ? { pos: want.pos } : said("noLineInStanza", { l, s, count: lines.length });
}
function stanzaAt(doc: Node, s: number, l: number | undefined): { pos: number } | Said {
  const { last, found } = findStanza(doc, s);
  if (!last) return said("noStanzas");
  if (!found) return said("noStanza", { s, last });
  return stanzaLine(found, s, l);
}
function stanzaHit(doc: Node, ask: string): { pos: number } | Said {
  const [s, l] = ask.trim().split(".").map((x) => parseInt(x, 10));
  return stanzaAt(doc, s, l);
}

const WORDS = {
  paragraph: { label: "Paragraph", askedFor: "a paragraph", none: said("nothingNumbered", { what: "paragraph" }) },
  verse: { label: "Verse", askedFor: "a verse", none: said("nothingNumbered", { what: "verse" }) },
  proseAndVerse: { label: "Line", askedFor: "a line or a paragraph", none: said("nothingNumbered", { what: "line or paragraph" }) },
  line: { label: "Line", askedFor: "a line or a page", none: said("nothingNumbered", { what: "line or page" }) },
} as const;
const wordsFor = (c: Asked) => WORDS[c.byBookChapterAndParagraph ? "paragraph" : c.byChapterAndVerse ? "verse" : c.proseByParagraphVerseByLine ? "proseAndVerse" : "line"];
const lineLabel = (c: Asked): "Line" | "Verse" | "Paragraph" => wordsFor(c).label;
type ToolbarLabels = { kind: AskKind; label: "Line" | "Verse" | "Paragraph" | "Verse Line"; pageLabel: "Page" | "Paragraph" | "Prose Paragraph" | "Go to passage" | "Go to section" };
/* a work of prose by paragraph and verse by line asks its verse by line and
   its prose by paragraph, each box only where the entry holds that form, the
   form named only where both stand */
function proseAndVerse(doc: Node): ToolbarLabels {
  const blocks = blocksOf(askedUnits(doc)), verse = blocks.some((b) => !prose(b)), proseHere = blocks.some(prose);
  if (verse && proseHere) return { kind: "both", label: "Verse Line", pageLabel: "Prose Paragraph" };
  return { kind: verse ? "line" : proseHere ? "page" : "none", label: "Line", pageLabel: "Paragraph" };
}
/* what the line box and the second box find on this entry, read with their
   labels so a box never finds what its label does not say: stanzas and
   printed pages keep the toolbar their fences ask for, whatever the work's
   convention (pin: goto.test › is read once with its label) */
type Finds = { line: "stanza" | "number"; page: "paragraph" | "page" };
const byForm = (doc: Node, c: Asked): boolean => c.proseByParagraphVerseByLine && !hasStanzas(doc) && !hasPages(doc);
const findsOf = (doc: Node, c: Asked): Finds => (byForm(doc, c) ? { line: "number", page: "paragraph" } : { line: hasStanzas(doc) ? "stanza" : "number", page: "page" });
function boxesOf(doc: Node | null, c: Asked): ToolbarLabels {
  if (!doc) return { kind: "none", label: lineLabel(c), pageLabel: "Page" };
  const alone = aloneOf(doc);
  if (alone) return { kind: "page", label: lineLabel(c), pageLabel: alone.box };
  return findsOf(doc, c).page === "paragraph" ? proseAndVerse(doc) : { kind: askKind(doc), label: lineLabel(c), pageLabel: "Page" };
}
/* the toolbar as this entry asks it: which boxes, their labels, what is said
   where nothing can be asked, and where there is no document to ask */
export function toolbarFor(doc: Node | null, c: Asked): ToolbarLabels & { none: Said; inMarkdown: Said } {
  return { ...boxesOf(doc, c), none: wordsFor(c).none, inMarkdown: said("switchToGo", { what: wordsFor(c).askedFor }) };
}
interface Entry { doc: Node; c: Asked }
export interface Standing { pos: number | null; asked: number | string }
export type Answer = { pos: number; asked: number | string; said: Said | null } | { said: Said };
const refused = (s: Said): Answer => ({ said: s });
const placed = (hit: { pos: number } | Said, standing: Standing): Answer => ("id" in hit ? refused(hit) : { pos: hit.pos, asked: standing.asked, said: null });
function pageAnswer(doc: Node, c: Asked, typed: string, standing: Standing): Answer {
  const why = askCheck(typed, "page", lineLabel(c).toLowerCase());
  if (why) return refused(why);
  const tok = typed.trim(), hit = pageHit(doc, tok);
  return hit ? placed(hit, standing) : refused(pageRefusal(doc, tok));
}
function paragraphAnswer(doc: Node, typed: string, standing: Standing): Answer {
  const why = askCheck(typed, "line", "paragraph");
  return why ? refused(why) : placed(paragraphHit(doc, parseInt(typed.trim(), 10)), standing);
}
/* a link's words on a page holding stanzas are `N` or `N.M`, stanza and line,
   one place each (pin: a link to a line › a link to a stanza, and line) */
function stanzaAnswer(doc: Node, typed: string, standing: Standing): Answer {
  const bad = stanzaAskCheck(typed);
  return bad ? refused(bad) : placed(stanzaHit(doc, typed), standing);
}
/* a stanza in arabic, or in roman in the modern form (iv, ix) or the old
   print's additive one (iiii, viiii): its digits never rising, v, l and d
   once each (pin: goto.test › a roman stanza is read in the modern form or
   the old print's additive one) */
const ROMAN: [number, string][] = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
const VALUE: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
function modern(n: number): string {
  let out = "";
  for (const [v, s] of ROMAN) while (n >= v) { out += s; n -= v; }
  return out;
}
const additive = (r: string): boolean => [...r].every((ch, i) => i === 0 || VALUE[r[i - 1]] >= VALUE[ch]) && !/([vld]).*\1/.test(r);
function stanzaNumber(typed: string): number | null {
  if (/^\d+$/.test(typed)) return parseInt(typed, 10);
  const r = typed.toLowerCase();
  if (!/^[ivxlcdm]+$/.test(r)) return null;
  if (additive(r)) return [...r].reduce((sum, ch) => sum + VALUE[ch], 0);
  const n = [...r].reduce((sum, ch, i) => sum + (VALUE[ch] < (VALUE[r[i + 1]] ?? 0) ? -VALUE[ch] : VALUE[ch]), 0);
  return modern(n) === r ? n : null;
}
/* the toolbar on a page in stanzas: a Stanza box and a Line box, a stanza alone
   its first line; each box names back what is not its number (pin: stanza ›
   ⌃⌘G stanza 2, line 1) (pin: stanza › ⌃⌘G line 3, no stanza) */
function boxesAnswer(doc: Node, stanza: string, line: string, standing: Standing): Answer {
  const st = stanza.trim(), ln = line.trim();
  if (ln && !/^\d+$/.test(ln)) return refused(said("notANumber", { typed: ln, noun: "line" }));
  if (!st) return refused(ln ? said("typeStanzaFor", { line: ln }) : said("typeStanza"));
  const n = stanzaNumber(st);
  if (n === null) return refused(said("notANumber", { typed: st, noun: "stanza" }));
  return placed(stanzaAt(doc, n, ln ? parseInt(ln, 10) : undefined), standing);
}
/* a link's landing says only an omitted line's word; the cycle goes on only
   where the same number is asked again */
function numberAnswer({ doc, c }: Entry, n: number | string, standing: Standing, from: "toolbar" | "link"): Answer {
  if (typeof n === "number" && c.byBookChapterAndParagraph) return placed(paragraphHit(doc, n), standing);
  /* the toolbar's Verse Line box counts verse alone; a link to a line still counts the prose's sentences, as it always has */
  const found = lineHits(doc, n, c.proseByParagraphVerseByLine && from === "toolbar"), noun = c.byChapterAndVerse ? "verse" : undefined;
  if (!found.hits.length) return refused(lineRefusal(found.blocks, n, noun));
  const hit = nextHit(found.hits, standing.pos, n === standing.asked);
  const tells = from === "toolbar" || hit.skipped;
  return { pos: hit.pos, asked: n, said: tells ? landingWord(hit, found, n, noun) : null };
}
function lineAnswer(at: Entry, typed: string, standing: Standing, from: "toolbar" | "link"): Answer {
  const label = askedLabel(at.doc, typed);
  if (label) return numberAnswer(at, label, standing, from);
  const why = askCheck(typed, "line", lineLabel(at.c).toLowerCase());
  return why ? refused(why) : numberAnswer(at, parseInt(typed.trim(), 10), standing, from);
}
/* what a box's words name on this page, typed or followed from a link (pin:
   a link to a line › a link to a stanza, and line) */
export type Words = { line: string } | { page: string } | { stanza: string; line: string };
export function ask(at: Entry, words: Words, standing: Standing, from: "toolbar" | "link"): Answer {
  const { doc, c } = at;
  const finds = findsOf(doc, c);
  const alone = "page" in words ? aloneOf(doc) : null;
  if (alone && "page" in words) return ALONE_ANSWERS[alone.kind](doc, words.page, standing);
  if ("page" in words) return finds.page === "paragraph" ? paragraphAnswer(doc, words.page, standing) : pageAnswer(doc, c, words.page, standing);
  if ("stanza" in words) return boxesAnswer(doc, words.stanza, words.line, standing);
  return finds.line === "stanza" ? stanzaAnswer(doc, words.line, standing) : lineAnswer(at, words.line, standing, from);
}
