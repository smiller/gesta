import { Fragment, Slice, type Node, type ResolvedPos } from "prosemirror-model";
import { Selection } from "prosemirror-state";
import { schema } from "../model/schema.ts";
import { serializeMarkdown } from "../model/serialize.ts";
import { blockUnits, fenceAt, paragraphOf, drawsInk, whollyIn, rowKind, renumbered, type Unit, type Side } from "./numbering.ts";
import { quotePrefix } from "../model/grammar.ts";
import { dropPageLabels } from "./copy.ts";

const N = schema.nodes;

export function inkBetween(doc: Node, a: number, b: number): boolean {
  if (b <= a) return false;
  let ink = false;
  doc.nodesBetween(a, b, (n, pos) => {
    if (ink) return false;
    if (n.isText) {
      const s = Math.max(a, pos) - pos, e = Math.min(b, pos + n.nodeSize) - pos;
      if (n.text!.slice(s, e).trim()) ink = true;
    } else if (n.type === N.image) ink = true;
    return !ink;
  });
  return ink;
}
/* an overlap holding ink, so a drag ending just past a row's edge does not
   pull that row in (pin: reference.test › a block inside a note, the
   label's top level, an end resting on a row) */
/* AT ANY DEPTH: a reference inside a quotation is a block like any other,
   and so is a verse block inside a note — Satires 1.10 opens one inside a
   note inside its verse, and stopped at the note its rows came out cut and
   fenced three deep (pin: reference.test › a block inside a note) */
function rowBlocks(doc: Node, topOnly = false): { node: Node; pos: number }[] {
  const out: { node: Node; pos: number }[] = [];
  doc.descendants((n, pos) => {
    if (n.type === N.verse || n.type === N.prose) out.push({ node: n, pos });
    return !topOnly;
  });
  return out;
}
const overlaps = (b: { node: Node; pos: number }, from: number, to: number): boolean => b.pos + b.node.nodeSize > from && b.pos < to;
function coveredUnits(doc: Node, from: number, to: number, { topOnly = false, side = "left" as Side } = {}): Unit[] {
  const inked = (u: Unit): boolean => inkBetween(doc, Math.max(from, u.pos), Math.min(to, u.pos + u.node.nodeSize));
  return rowBlocks(doc, topOnly).filter((b) => overlaps(b, from, to)).flatMap((b) => blockUnits(b.node, b.pos, 0, side).filter(inked));
}
/* a line's original text: a pair's first cell, and where it starts */
const original = (u: Unit): { cell: Node; start: number } => u.node.type === N.pair ? { cell: u.node.child(0), start: u.pos + 2 } : { cell: u.node, start: u.pos + 1 };
/* the original's halves meet at its first run of two spaces between words:
   where the first ends and the second starts, as offsets into it */
function caesura(cell: Node): { cut: number; rest: number; t: string } | null {
  if (!cell.isTextblock) return null;
  const t = cell.textBetween(0, cell.content.size, undefined, "\ufffc");
  const m = /\S( {2,})\S/.exec(t);
  return m ? { cut: m.index + 1, rest: m.index + 1 + m[1].length, t } : null;
}
/* which halves of a line the selection inks; null for a line with no
   halves, or none of the original selected */
function halvesInked(u: Unit, from: number, to: number): { a: boolean; b: boolean } | null {
  const { cell, start } = original(u);
  const c = caesura(cell);
  if (!c) return null;
  const { cut, rest, t } = c;
  const s = from - start, e = to - start;
  const inked = (x: number, y: number): boolean => x < y && !!t.slice(x, y).trim();
  const halves = { a: inked(Math.max(s, 0), Math.min(e, cut)), b: inked(Math.max(s, rest), Math.min(e, t.length)) };
  return halves.a || halves.b ? halves : null;
}
/* the sentence whose English holds `pos`: its block's first position, its
   row's index, and the last row it stands beside, before the next sentence
   or a note */
const inEnglishCell = ($p: ResolvedPos, d: number): boolean => $p.parent.type === N.cell && $p.node(d - 1).type === N.pair && $p.index(d - 1) === 1;
const isDualBlock = (b: Node): boolean => b.type === N.verse && !!b.attrs.dual;
const besideEnglish = (row: Node): boolean => row.type === N.line || (row.type === N.pair && !row.child(1).content.size);
function lastBeside(block: Node, first: number): number {
  let last = first;
  for (let k = first + 1; k < block.childCount; k++) {
    const row = block.child(k);
    /* a skipped line number and a stanza gap stand in the Latin column under
       the English as no row (pin: passage.test › a sentence's Latin runs on
       past a skipped line number) */
    if (row.type === N.skip || row.type === N.gap) continue;
    if (!besideEnglish(row)) break;
    last = k;
  }
  return last;
}
function sentenceAt(doc: Node, pos: number): { start: number; block: Node; first: number; last: number } | null {
  const $p = doc.resolve(pos), d = $p.depth;
  if (d < 3 || !inEnglishCell($p, d)) return null;
  const block = $p.node(d - 2);
  if (!isDualBlock(block)) return null;
  const first = $p.index(d - 2);
  return { start: $p.start(d - 2), block, first, last: lastBeside(block, first) };
}
const rowAt = (s: { start: number; block: Node }, i: number): number => {
  let at = s.start;
  for (let k = 0; k < i; k++) at += s.block.child(k).nodeSize;
  return at;
};

/* an end widens only where the selection holds some of its cell's words:
   one resting at a cell's edge pulled in a sentence no one selected (pin:
   reference.test › an end resting at an English cell's edge) */
function inked(doc: Node, end: number, from: number, to: number): boolean {
  const $p = doc.resolve(end);
  if ($p.parent.type !== N.cell) return false;
  return !!doc.textBetween(Math.max(from, $p.start()), Math.min(to, $p.end())).trim();
}

/* a selection with an end in a sentence's English, widened to the Latin
   the sentence stands beside: from its own row's start to the end of the
   last row before the next sentence (pin: reference.test › a selection in
   a sentence's English takes the Latin) */
function sentenceRange(doc: Node, from: number, to: number): [number, number] {
  const a = inked(doc, from, from, to) ? sentenceAt(doc, from) : null, b = inked(doc, to, from, to) ? sentenceAt(doc, to) : null;
  const start = a ? rowAt(a, a.first) + 2 : from;
  const end = b ? Math.max(to, rowAt(b, b.last) + b.block.child(b.last).nodeSize - (b.block.child(b.last).type === N.pair ? 2 : 1)) : to;
  return [start, end];
}

/* the blocks the passage's lines stand in, in order; a row with nothing on
   the left is in its block by the right column (pin: reference.test › a
   passage running from one block numbered on both sides) */
function blocksOf(doc: Node, lines: Passage["lines"]): Block[] {
  const units = [...lines(), ...lines({ side: "right" })];
  return [...new Set(units.map((u) => u.blockPos))].sort((a, b) => a - b).map((pos) => ({ node: doc.nodeAt(pos)!, pos }));
}
const atTop = (doc: Node, b: Block): boolean => doc.resolve(b.pos).depth === 0;
const plainVerse = (b: Node): boolean => b.type === N.verse && b.attrs.stanza == null;
const sameKind = (a: Node, b: Node): boolean => plainVerse(a) && plainVerse(b) && a.attrs.dual === b.attrs.dual && (a.attrs.facing == null) === (b.attrs.facing == null);
const passedBetween = (n: Node): boolean => n.type === N.heading || !drawsInk(n);
function onlyHeadingsBetween(doc: Node, a: Block, b: Block): boolean {
  let only = true;
  doc.nodesBetween(a.pos + a.node.nodeSize, b.pos, (n) => { if (!passedBetween(n)) only = false; return false; });
  return only;
}
const joinable = (doc: Node, a: Block, b: Block): boolean => atTop(doc, a) && atTop(doc, b) && sameKind(a.node, b.node) && onlyHeadingsBetween(doc, a, b);
interface Ends { first: Unit; last: number }
function endsOf(b: Block, side: Side): Ends | null {
  const lines = blockUnits(b.node, b.pos, 0, side).filter((u) => u.line);
  return lines.length ? { first: lines[0], last: lines[lines.length - 1].line } : null;
}
/* a block opening with the rest of a line takes that line's number: the
   block before ended on its first part (pin: reference.test › a block
   opening with the rest of the line) */
const followsOn = (a: Ends, b: Ends): boolean => b.first.line === a.last + 1 || (b.first.line === a.last && b.first.node.attrs.kind === "cont");
const pairwise = <T>(xs: T[], ok: (a: T, b: T) => boolean): boolean => xs.every((x, i) => i === 0 || ok(xs[i - 1], x));
const SIDES: Side[] = ["left", "right"];
/* a block with no numbered lines on a side is passed over there: one of
   stage directions alone stands between lines numbered straight on (pin:
   reference.test › a block with no numbered lines between) */
const numberedOn = (blocks: Block[]): boolean =>
  SIDES.every((side) => pairwise(blocks.map((b) => endsOf(b, side)).filter((e): e is Ends => e != null), followsOn));
const stanzaRun = (doc: Node, blocks: Block[]): boolean => blocks.every((b) => atTop(doc, b) && b.node.attrs.stanza != null);
/* more than one block and no stanza run: numbered straight on only in a
   passage spanRefusal has passed, which it does not check again */
function runOf(p: Passage): Block[] | null {
  const blocks = p.blocks();
  return blocks.length > 1 && !stanzaRun(p.doc, blocks) ? blocks : null;
}
/* TWO BLOCKS ARE ONE PASSAGE ONLY NUMBERED STRAIGHT ON: blocks numbered
   apart have no one range (pin: reference.test › two verse blocks not
   numbered straight on) (pin: reference.test › verse blocks numbered
   straight on are one passage) — and a run of top-level stanzas, each
   numbering its own lines (pin: reference.test › a work in stanza fences
   refers by stanza) */
function spanRefusal(p: Passage): Refusal | null {
  /* a span touching one block at most is in one: the walk of every line it
     holds took 16 ms over a 3000-line page selected whole (MEASURED) */
  if (rowBlocks(p.doc).filter((b) => overlaps(b, p.from, p.to)).length <= 1) return null;
  const run = runOf(p);
  if (!run) return null;
  if (!pairwise(run, (a, b) => joinable(p.doc, a, b))) return "two-blocks";
  return numberedOn(run) ? null : "numbered-apart";
}
/* THE PASSAGE IS A QUOTATION NODE, serialized once: a textual filter over
   serialized lines misread a note's fence lines inside a verse block, a
   refused `:::` paragraph and a gap at a fence's edge (pin: passage.test
   › the passage is a quotation node) */
function quoted(blocks: Node[]): string {
  return serializeMarkdown(schema.nodes.doc.create(null, [N.blockquote.create(null, blocks)])).trim();
}
/* does the selection reach ink the row arms cannot carry — loose prose,
   a pipe-less prose fence, a note's own paragraph outside a nested block:
   ink outside the blocks whose units the selection covers: skipping every
   row block's whole span hid a note's paragraph inside an outer block, and
   a drag from a nested pair into it dropped the paragraph (pin:
   passage.test › the number on the right block at every depth) */
/* `run`: blocks numbered straight on, the headings between them no prose */
function coversProse({ doc, from, to, lines }: Passage, run: Block[] | null = null): boolean {
  const blocks = new Set(run ? run.map((b) => b.pos) : lines().map((u) => u.blockPos));
  const betweenRun = (at: number): boolean => !!run && at > from;
  let at = from;
  for (const b of rowBlocks(doc)) {
    if (!blocks.has(b.pos)) continue;
    const end = b.pos + b.node.nodeSize;
    if (!betweenRun(at) && inkBetween(doc, at, Math.min(b.pos, to))) return true;
    at = Math.max(at, end);
  }
  return inkBetween(doc, at, to);
}
/* the selection's ends moved off a pair's cells: out to the whole row
   where the selection covers ink in it, off the row where it does not
   (a passage is whole rows, never a cell: a drag from a pair's last cell
   into the paragraph after it cut a cell out, and an end merely resting at
   a row's edge widened to a whole row no one selected) (pin: passage.test
   › no cut through a pair) */
function wholeRows(doc: Node, from: number, to: number): [number, number] {
  const $from = doc.resolve(from), $to = doc.resolve(to);
  let a = from, b = to;
  for (let d = $from.depth; d >= 1; d--) if ($from.node(d).type === N.pair) {
    a = inkBetween(doc, from, Math.min(to, $from.after(d))) ? $from.before(d) : $from.after(d);
    break;
  }
  for (let d = $to.depth; d >= 1; d--) if ($to.node(d).type === N.pair) {
    b = inkBetween(doc, Math.max(from, $to.before(d)), to) ? $to.after(d) : $to.before(d);
    break;
  }
  return [a, b];
}
/* the cut with the containers around THE WHOLE of it unwrapped: a reference
   referenced again is quoted ONE level deep, however many quotations, notes or
   cards deep it stood — a quoted pair referenced again came out at one level, a
   quoted paragraph at two (pin: passage.test › no cut through a pair, one
   quote level). A container holding only ONE END stays: a drag from a
   reference into the line after it keeps the pair quoted beside the line
   that was not, as the source had them. Every edge break comes off a
   paragraph, a gap row off a cut block's edge, and a block with no ink goes
   — inside a retained container as well: one break of two stayed, an empty
   paragraph stood in the nested box, and an edge gap painted an empty row
   under the opener (pin: passage.test › the number on the right block at
   every depth, the nested box trimmed, an edge gap off) */
const CONTAINERS = new Set(["blockquote", "note", "card", "grid"]);
/* a margin-note is a note on the text, not the text (pin: passage.test ›
   a margin-note is left out of a passage in loose prose too) */
const keep = (b: Node): boolean => b.type !== N.margin_note && (b.type === N.gap || drawsInk(b));
/* one gap stands where a margin-note stood between two (pin: passage.test ›
   a margin-note left out between two stanza gaps leaves one gap) */
function withoutMarginNotes(rows: Node[]): Node[] {
  const out: Node[] = [];
  let dropped = false;
  for (const row of rows) {
    if (row.type === N.margin_note) { dropped = true; continue; }
    const doubled = dropped && row.type === N.gap && out[out.length - 1]?.type === N.gap;
    dropped = false;
    if (!doubled) out.push(row);
  }
  return out;
}
function trimmedContainer(b: Node): Node {
  const inner: Node[] = [];
  b.forEach((c) => { const t = trimmed(c); if (keep(t)) inner.push(t); });
  return b.copy(Fragment.from(inner));
}
function trimmedRows(b: Node): Node {
  const all: Node[] = [];
  b.forEach((row) => { all.push(row); });
  const rows = withoutMarginNotes(all);
  while (rows.length && rows[0].type === N.gap) rows.shift();
  while (rows.length && rows[rows.length - 1].type === N.gap) rows.pop();
  return b.copy(Fragment.from(rows));
}
function trimmedParagraph(b: Node): Node {
  let c = b.content;
  while (c.firstChild?.type === N.hard_break) c = c.cut(c.firstChild.nodeSize);
  while (c.lastChild?.type === N.hard_break) c = c.cut(0, c.size - c.lastChild.nodeSize);
  return b.copy(c);
}
function trimmed(b: Node): Node {
  if (CONTAINERS.has(b.type.name)) return trimmedContainer(b);
  if (b.type === N.verse || b.type === N.prose) return trimmedRows(b);
  return b.type === N.paragraph ? trimmedParagraph(b) : b;
}
function unquoted(cut: Node): Node[] {
  let n = cut;
  while (n.childCount === 1 && CONTAINERS.has(n.firstChild!.type.name)) n = schema.nodes.doc.create(null, n.firstChild!.content);
  const blocks: Node[] = [];
  n.forEach((b) => { const t = trimmed(b); if (keep(t)) blocks.push(t); });
  return blocks;
}
/* THE QUOTED PASSAGE IS A QUOTATION: prose and a stanza's lines quote
   with "> " markers; a verse block copies as its own fence, numbered from
   its first quoted line, a dual-language one keeping the two columns —
   INSIDE the quotation: bare beside a reference, it read as the entry's own
   verse (pin: passage.test › a paired block copies as its own fence
   inside the quotation) (pin: passage.test › a single-column passage
   quotes whole rows as its own fence). In a row block the ROW is the unit and whole rows are quoted,
   the contiguous run carrying the stanza gaps between them; a nested
   note stays behind and a page-turn row is dropped. In loose prose the
   unit is the selection, widened to whole pair rows. */
/* the passage carries no page marker, dropped as its rows are written:
   dropped before, a page-turn row was quoted as a blank line
   (pin: passage.test › the quoted passage sheds its page markers)
   (pin: passage.test › a page-turn row in a quoted run is left out)
   (pin: passage.test › a page-turn row is left out of a quoted run that starts in prose) */
const isTurn = (row: Node): boolean => {
  if (drawsInk(row)) return false;
  let turn = false;
  row.descendants((n) => { if (n.type === N.page_label) turn = true; return !turn; });
  return turn;
};
function dropTurns(frag: Fragment): Fragment {
  const out: Node[] = [];
  frag.forEach((n) => {
    if (n.isTextblock || n.isLeaf) out.push(n);
    else if (n.type === N.verse || n.type === N.prose) { const rows: Node[] = []; n.forEach((r) => { if (!isTurn(r)) rows.push(r); }); out.push(n.copy(Fragment.from(rows))); }
    else out.push(n.copy(dropTurns(n.content)));
  });
  return Fragment.from(out);
}
interface Quoting extends Passage { byHalves: boolean; paragraphs: boolean; inLine: boolean }
/* capitals and a colon, a bracket between them: `DOCTOR [on screen]: ` */
const NAME = /^(?=[^:]*\p{Lu})[\p{Lu}\d][^:\p{Ll}[({]*(?:[[({][^:\])}]*[\])}[]?\s*)?:+\s+/u;
function withName(p: Quoting, blocks: Node[]): Node[] {
  const $from = p.doc.resolve(p.from), line = $from.parent, [first, ...rest] = blocks;
  if (line.type !== N.paragraph || first?.type !== N.paragraph) return blocks;
  const name = NAME.exec(textOf(line))?.[0].length ?? 0;
  /* a passage begun inside the name lacks only the part before it */
  const before = dropPageLabels(line.content.cut(0, Math.min(name, $from.parentOffset)));
  return [first.copy(before.append(first.content)), ...rest];
}
function loosePassage(p: Quoting): string {
  const [a, b] = wholeRows(p.doc, p.from, p.to);
  const cut = p.doc.cut(a, b);
  /* renumbered BEFORE anything is unwrapped or dropped: after, the number
     landed on the wrong block once a truncated remainder had been
     dropped, and on the outer block of a verse inside a note inside a
     verse (pin: passage.test › the number on the right block at every depth) */
  const blocks = unquoted(renumbered(p.doc, a, cut.copy(dropPageLabels(dropTurns(cut.content))), p.paragraphs));
  return quoted(p.inLine ? withName(p, blocks) : blocks);
}
function byBlock(units: Unit[]): Unit[][] {
  const groups: Unit[][] = [];
  for (const u of units) {
    const last = groups[groups.length - 1];
    if (last && last[0].blockPos === u.blockPos) last.push(u);
    else groups.push([u]);
  }
  return groups;
}
function passageMd(passage: Passage, how: How): string {
  const p: Quoting = { ...passage, byHalves: !!how.halves, paragraphs: !!how.paragraphs, inLine: !!how.inLine };
  const units = p.lines();
  const run = runOf(p);
  if (run) return coversProse(p, run) ? loosePassage(p) : joinedPassage(p, run);
  if (!units.length || coversProse(p)) return loosePassage(p);
  /* a run across stanzas:
     each stanza's rows quoted as one block's are, a blank quoted line
     between them, as the stanza gap stands in print (pin: reference.test ›
   stanzas refer by stanza under the canto's key, and a run across a stanza
   gap is allowed and quoted whole) */
  return byBlock(units).map((group) => blockPassage(p, group)).join("\n" + quotePrefix("") + "\n");
}
/* A SELECTION WIDENED TO WHOLE WORDS: back to the start of the word it starts in and on to the end of the word
   it ends in, past the spaces and punctuation it starts on into the next
   line if need be, an opening mark before the first word kept, one with no
   word after it passed over; nothing but spaces and punctuation selected
   stays as it was
   (pin: passage.test › wordEdges) (pin: passage.test › a passage begun at the end of a line)
   (pin: passage.test › a passage begun on an opening mark) */
const inWord = (ch: string): boolean => /[\p{L}\p{N}’'-]/u.test(ch);
const opening = (ch: string): boolean => /[“‘«(\[]/.test(ch);
const textOf = (n: Node): string => n.textBetween(0, n.content.size, undefined, "￼");
const midWord = (t: string, i: number): boolean => i > 0 && i < t.length && inWord(t[i - 1]) && inWord(t[i]);
/* French sets a « off by a space. The same mark closes, as in German, after a
   letter or a stop, or a » nothing has closed (pin: passage.test › a passage
   begun on a « set off) */
const inGermanQuote = (before: string): boolean => before.split("»").length > before.split("«").length;
const spacedMark = (t: string, i: number): boolean => t[i] === "«" && !inGermanQuote(t.slice(0, i)) && /^\s[\p{L}\p{N}]/u.test(t.slice(i + 1, i + 3)) && !/\S/.test(t[i - 1] ?? "");
const opensWord = (t: string, i: number): boolean => (opening(t[i]) && inWord(t[i + 1] ?? "")) || spacedMark(t, i);
const passedAtStart = (t: string, i: number): boolean => i < t.length && !inWord(t[i]) && !opensWord(t, i);
const markBefore = (t: string, i: number): boolean => i > 0 && i < t.length && opening(t[i - 1]) && inWord(t[i]);
function startIndex(t: string, i: number): number {
  while (midWord(t, i)) i--;
  while (passedAtStart(t, i)) i++;
  if (spacedMark(t, i - 2)) return i - 2;
  return markBefore(t, i) ? i - 1 : i;
}
const passedAtEnd = (ch: string): boolean => /\s/.test(ch) || opening(ch);
function endIndex(t: string, j: number): number {
  while (midWord(t, j)) j++;
  while (j > 0 && passedAtEnd(t[j - 1])) j--;
  return j;
}
function startEdge(doc: Node, a: number, b: number): number {
  for (let $a = doc.resolve(a); $a.parent.isTextblock && a < b;) {
    const t = textOf($a.parent), i = startIndex(t, $a.parentOffset);
    a = a - $a.parentOffset + i;
    if (i < t.length) break;
    const next = Selection.findFrom(doc.resolve($a.after()), 1, true);
    if (!next || next.from >= b) break;
    a = next.from;
    $a = doc.resolve(a);
  }
  return a;
}
function endEdge(doc: Node, a: number, b: number): number {
  for (let $b = doc.resolve(b); $b.parent.isTextblock && b > a;) {
    const t = textOf($b.parent), j = endIndex(t, $b.parentOffset);
    b = b - $b.parentOffset + j;
    if (j > 0) break;
    const prev = Selection.findFrom(doc.resolve($b.before()), -1, true);
    if (!prev || prev.from <= a) break;
    b = prev.from;
    $b = doc.resolve(b);
  }
  return b;
}
function wordEdges(doc: Node, from: number, to: number): [number, number] {
  const a = startEdge(doc, from, to), b = endEdge(doc, a, to);
  return a < b ? [a, b] : [from, to];
}
/* a line the selection starts or ends inside is quoted from where it
   starts to where it ends; the line's number stands
   (pin: reference.test › a passage starting or ending inside a line) */
function partOf(row: Node, pos: number, from: number, to: number): Fragment {
  if (!row.isTextblock) return row.content;
  const start = pos + 1, end = start + row.content.size;
  return row.content.cut(Math.max(from, start) - start, Math.min(to, end) - start);
}
type RowEnds = [Unit | null, Unit | null];
/* Old English verse beside its translation: the original quoted from the half
   the passage starts on to the half it ends on, the translation whole, as it
   cannot be divided by half-lines (pin: reference.test › Old English verse with
   its translation quotes the original) */
function fromTheHalf(row: Node, [first, last]: RowEnds, from: number, to: number): Node {
  const c = caesura(row.child(0)), h = halvesInked(first || last!, from, to);
  if (!c || !h) return row;
  const a = first && !h.a ? c.rest : 0, b = last && !h.b ? c.cut : row.child(0).content.size;
  return row.copy(Fragment.from([row.child(0).copy(row.child(0).content.cut(a, b)), row.child(1)]));
}
type RowAt = { node: Node; pos: number };
interface BlockRun { p: Quoting; units: Unit[]; block: Node; blockPos: number; rows: RowAt[]; paired: boolean }
function rowsAt(block: Node, blockPos: number): RowAt[] {
  const rows: RowAt[] = [];
  block.forEach((row, offset) => rows.push({ node: row, pos: blockPos + 1 + offset }));
  return rows;
}
const coveredRow = (p: Quoting, r: RowAt): boolean => drawsInk(r.node) && inkBetween(p.doc, Math.max(p.from, r.pos), Math.min(p.to, r.pos + r.node.nodeSize));
/* the run's ends widen to covered non-unit rows (a prose block's heading
   row), stepping over ink-less rows */
function widened(c: BlockRun, i: number, step: number): number {
  let end = i;
  for (let j = i + step; j >= 0 && j < c.rows.length; j += step) {
    if (!drawsInk(c.rows[j].node)) continue;
    if (!coveredRow(c.p, c.rows[j])) break;
    end = j;
  }
  return end;
}
function rowEnds(c: BlockRun, i: number): RowEnds {
  const row = c.rows[i];
  if (!c.p.byHalves || row.node.type !== N.pair) return [null, null];
  const at = (u: Unit): Unit | null => (u.pos === row.pos ? u : null);
  return [at(c.units[0]), at(c.units[c.units.length - 1])];
}
function runRow(c: BlockRun, i: number): Node | null {
  const row = c.rows[i].node;
  if (row.type === N.note || isTurn(row)) return null;
  const ends = rowEnds(c, i);
  const cut = ends[0] || ends[1] ? fromTheHalf(row, ends, c.p.from, c.p.to) : row;
  return row.copy(dropPageLabels(c.paired ? cut.content : partOf(row, c.rows[i].pos, c.p.from, c.p.to)));
}
/* a skipped line number goes with the quotation, or the lines after it lose its number (pin: reference.test › a passage across a skipped line number) */
const asFenceRow = (row: Node): Node => (row.type === N.gap || row.type === N.skip || drawsInk(row) ? row : N.gap.create());
/* the block's own count at the first kept row, whatever the row is: a
   direction alone as the block's last row was numbered 1 (pin:
   reference.test › a block inside a note, the label's top level, an end
   resting on a row, blanks, depth, the count before) */
function fencedRun(c: BlockRun, kept: Node[], first: number): string {
  const rows = c.paired ? kept : kept.map(asFenceRow);
  /* (pin: reference.test › a prosimetrum's sentence quotes that sentence) */
  const at = c.p.paragraphs && c.block.type === N.prose ? { start: paragraphOf(c.p.doc, c.units[0]) } : fenceAt(c.block, c.blockPos, c.rows[first].pos);
  return quoted([c.block.type.create({ ...c.block.attrs, ...at }, rows)]);
}
function lineQuote(row: Node): string {
  if (row.type === N.gap || !drawsInk(row)) return quotePrefix("");
  const line = serializeMarkdown(schema.nodes.doc.create(null, [N.paragraph.create(null, row.content)]));
  return "> " + line.replace(/\s*\n\s*/g, " ").trim();
}
/* a stanza's own count is its stanza's, so a run from inside one quotes as lines */
const quotesAsFence = (c: BlockRun): boolean => c.paired || (c.block.type === N.verse && c.block.attrs.stanza == null);
/* the speaker of a passage begun inside a speech: the bold row last above
   its first line. A bold number is a section's, and names no one (pin:
   passage.test › a bold number over verse) */
function speakerAbove(doc: Node, covered: Unit[]): Node | null {
  const first = covered.find((u) => u.kind !== "stage");
  if (first?.kind !== "line") return null;
  const row = blockUnits(doc.nodeAt(first.blockPos)!, first.blockPos, 0).filter((u) => u.kind === "speaker" && u.pos < first.pos).pop()?.node;
  return row && /\p{L}/u.test(row.textContent) ? row.copy(dropPageLabels(row.content)) : null;
}
interface KeptRun { c: BlockRun; kept: Node[]; first: number }
function keptRun(p: Quoting, units: Unit[]): KeptRun {
  const blockPos = units[0].blockPos, block = p.doc.nodeAt(blockPos)!, rows = rowsAt(block, blockPos);
  const c: BlockRun = { p, units, block, blockPos, rows, paired: units.some((u) => u.node.type === N.pair) };
  const first = widened(c, rows.findIndex((r) => r.pos === units[0].pos), -1);
  const last = widened(c, rows.findIndex((r) => r.pos === units[units.length - 1].pos), 1);
  const speaker = speakerAbove(p.doc, units);
  const run: Node[] = speaker ? [speaker] : [];
  for (let i = first; i <= last; i++) {
    const row = runRow(c, i);
    if (row) run.push(row);
  }
  return { c, kept: withoutMarginNotes(run), first };
}
/* blocks numbered straight on quote as one fence, numbered from its first
   line, a gap where two met; a heading between stays behind (pin:
   reference.test › a heading between verse blocks numbered straight on) */
function joinedPassage(p: Quoting, blocks: Block[]): string {
  const units = [...p.lines(), ...p.lines({ side: "right" })];
  const inBlock = (b: Block): Unit[] => [...new Map(units.filter((u) => u.blockPos === b.pos).map((u) => [u.pos, u])).values()].sort((x, y) => x.pos - y.pos);
  const runs = blocks.map((b) => keptRun(p, inBlock(b)));
  const rows = runs.flatMap((r, i) => (i ? [N.gap.create(), ...r.kept] : r.kept));
  return fencedRun({ ...runs[0].c, paired: runs.some((r) => r.c.paired) }, rows, runs[0].first);
}
function blockPassage(p: Quoting, units: Unit[]): string {
  const { c, kept, first } = keptRun(p, units);
  if (quotesAsFence(c)) return fencedRun(c, kept, first);
  /* quoted as lines a skipped line number has no place, and a blank would
     read as a stanza gap (pin: passage.test › a stanza's quotation leaves
     a skipped line number out) */
  return kept.filter((row) => row.type !== N.skip).map(lineQuote).join("\n");
}
/* the blocks numbered on both sides holding the whole selection, outside a
   note: one, or a run with only headings between, which the refusals hold
   to blocks numbered straight on. THE TOP LEVEL ALONE: a block quoted
   inside an entry is that entry's passage (pin: reference.test › a block
   can be quoted by its translation alone only where) */
const inNote = ($x: ResolvedPos): boolean => {
  for (let d = 2; d <= $x.depth; d++) if ($x.node(d).type === N.note) return true;
  return false;
};
const isFacing = (n: Node): boolean => n.type === N.verse && n.attrs.facing != null;
const inFacing = ($x: ResolvedPos): boolean => $x.depth >= 1 && !inNote($x) && isFacing($x.node(1));
function facingRun(doc: Node, from: number, to: number): Block[] | null {
  const $a = doc.resolve(from), $b = doc.resolve(to);
  if (!inFacing($a) || !inFacing($b)) return null;
  const tops: Block[] = [], [lo, hi] = [$a.before(1), $b.before(1)];
  doc.forEach((node, pos) => { if (pos >= lo && pos <= hi) tops.push({ node, pos }); });
  const facing = tops.filter((b) => isFacing(b.node));
  return pairwise(facing, (x, y) => onlyHeadingsBetween(doc, x, y)) ? facing : null;
}
/* the right column alone as one column's verse, numbered from its first
   line: each row the selection inks gives its line, cut only where the selection starts or ends inside it (pin:
   reference.test › the translation alone: every row the selection inks);
   the gaps and apparatus between kept, and a line that would read as
   apparatus alone declared a line, or the lines after it lose a number
   (pin: reference.test › the translation alone keeps its verse
   paragraphs' gaps) */
interface TranslationRun { doc: Node; from: number; to: number; units: Unit[]; rows: Node[]; lastLine: number }
function rightWords(c: TranslationRun, row: Node, pos: number): Fragment {
  const start = pos + 1 + row.child(0).nodeSize + 1, end = start + row.child(1).content.size;
  const lo = Math.max(c.from, start), hi = Math.min(c.to, end);
  return inkBetween(c.doc, lo, hi) ? row.child(1).content.cut(lo - start, hi - start) : row.child(1).content;
}
/* a rest is one whose line was the last quoted: a block opening with the
   rest of the line the block before ends on numbers it as the block's start
   (pin: reference.test › blocks numbered on both sides, the second opening
   with the rest) */
function lineKind(c: TranslationRun, row: Node, line: Node, u: Unit): string | null {
  if (row.attrs.kind === "cont" && u.line === c.lastLine) return "cont";
  return whollyIn(line, schema.marks.strong) || whollyIn(line, schema.marks.em) ? "line" : null;
}
function translatedLine(c: TranslationRun, row: Node, pos: number, u: Unit | undefined): Node {
  const line = N.line.create(null, dropPageLabels(rightWords(c, row, pos)));
  const kind = u ? lineKind(c, row, line, u) : null;
  return kind ? N.line.create({ kind }, line.content) : line;
}
function translationRow(c: TranslationRun, row: Node, pos: number): void {
  if (row.type === N.gap) {
    if (c.rows.length && c.rows[c.rows.length - 1].type !== N.gap) c.rows.push(row);
    return;
  }
  if (row.type !== N.pair || !drawsInk(row.child(1))) return;
  const u = c.units.find((v) => v.pos === pos);
  c.rows.push(translatedLine(c, row, pos, u));
  if (u) c.lastLine = u.line;
}
function translationRows(c: TranslationRun, block: Block): void {
  const units = c.units.filter((u) => u.blockPos === block.pos);
  if (!units.length) return;
  if (c.rows.length) c.rows.push(N.gap.create());
  const lo = units[0].pos, hi = units[units.length - 1].pos;
  block.node.forEach((row, offset) => {
    const pos = block.pos + 1 + offset;
    if (pos >= lo && pos <= hi) translationRow(c, row, pos);
  });
}
/* a run of blocks numbered straight on quotes as one, a gap where two met
   (pin: reference.test › blocks numbered on both sides and straight on) */
function translationPassage({ doc, from, to, lines }: Passage, blocks: Block[]): string | null {
  const units = lines({ top: true, side: "right" }).filter((u) => blocks.some((b) => b.pos === u.blockPos));
  if (!units.length) return null;
  const c: TranslationRun = { doc, from, to, units, rows: [], lastLine: 0 };
  for (const block of blocks) translationRows(c, block);
  const speaker = speakerAbove(doc, units);
  const rows = speaker?.type === N.pair ? [N.line.create(null, speaker.child(1).content), ...c.rows] : c.rows;
  return quoted([N.verse.create({ start: units[0].line }, rows)]);
}
function refusalOver(p: Passage): Refusal | null {
  const { doc, from, to } = p;
  let inCode = false;
  doc.nodesBetween(from, to, (n) => { if (n.type === N.code_block) inCode = true; return !inCode; });
  if (inCode) return "code";
  const $from = doc.resolve(from);
  for (let d = $from.sharedDepth(to); d > 0; d--) if ($from.node(d).type === N.margin_note) return "margin-note";
  return spanRefusal(p);
}

type Block = { node: Node; pos: number };
export type Refusal = "select" | "code" | "margin-note" | "two-blocks" | "numbered-apart" | "no-translation";
export interface Passage {
  readonly doc: Node;
  /* the words quoted: the selection widened to whole words and to the Latin a sentence stands beside */
  readonly from: number;
  readonly to: number;
  /* the blocks numbered on both sides holding the whole passage: one, or a run numbered straight on */
  readonly facing: Block[] | null;
  lines(at?: { top?: boolean; side?: Side }): Unit[];
  /* the blocks its lines stand in, in order */
  blocks(): Block[];
  /* which halves of a line the passage inks; null for a line with no halves */
  halves(u: Unit): { a: boolean; b: boolean } | null;
}
function passageOver(doc: Node, from: number, to: number): Passage {
  const walks = new Map<string, Unit[]>();
  const lines = ({ top = false, side = "left" as Side } = {}): Unit[] => {
    const key = top + side;
    if (!walks.has(key)) walks.set(key, coveredUnits(doc, from, to, { topOnly: top, side }));
    return walks.get(key)!;
  };
  let held: Block[] | null = null;
  const blocks = (): Block[] => (held ??= blocksOf(doc, lines));
  return { doc, from, to, facing: facingRun(doc, from, to), lines, blocks, halves: (u) => halvesInked(u, from, to) };
}
/* a counted line the passage starts or ends inside, its words quoted all
   italic or bold, is declared a line: they read as a direction or a speaker,
   and it lost its number (pin: passage.test › a line quoted by its italic) */
const countedByItsWords = ($at: ResolvedPos): boolean =>
  $at.parent.type === N.line && $at.node(-1).type === N.verse && $at.node(-1).attrs.stanza == null && !$at.parent.attrs.kind && rowKind($at.parent) === "line";
function declaredAt(doc: Node, at: number, from: number, to: number): Node {
  const $at = doc.resolve(at), row = $at.parent;
  if (!countedByItsWords($at)) return doc;
  const pos = $at.before();
  if (rowKind(row.copy(partOf(row, pos, from, to))) === "line") return doc;
  return doc.replace(pos, pos + row.nodeSize, new Slice(Fragment.from(N.line.create({ ...row.attrs, kind: "line" }, row.content)), 0, 0));
}
/* the selection widened to the Latin a sentence stands beside, then to whole
   words: punctuation alone puts no row in (pin: pairMarks.test › punctuation
   alone puts no row in); the refusals read those words, not the selection as
   made (pin: reference.test › a passage begun at the end of one verse block's) */
export function passageAt(doc: Node, from: number, to: number): Passage | { refused: Refusal } {
  if (from >= to) return { refused: "select" };
  const [a, b] = wordEdges(doc, ...sentenceRange(doc, from, to));
  const p = passageOver(declaredAt(declaredAt(doc, a, a, b), b, a, b), a, b);
  const refused = refusalOver(p);
  return refused ? { refused } : p;
}
/* what Ref quotes, and with `all` what Ref (all) quotes: a passage in a
   block numbered on both sides is quoted by its translation column alone,
   refused where it inks none of it, unless both columns are asked for;
   `paragraphs`: a prose fence that counts paragraphs; `inLine`: a paragraph
   opens with its speaker's name */
interface How { halves?: boolean; paragraphs?: boolean; inLine?: boolean; all?: boolean }
export function quotation(p: Passage, how: How): { text: string } | { refused: "no-translation" } {
  if (how.all || !p.facing) return { text: passageMd(p, how) };
  const alone = translationPassage(p, p.facing);
  return alone ? { text: alone } : { refused: "no-translation" };
}
/* what the passage's rows hold beyond the selection: a range per text, a
   note's own text left out */
export function marked(p: Passage, from: number, to: number): [number, number][] {
  const [a, b] = wholeRows(p.doc, p.from, p.to);
  const out: [number, number][] = [];
  const add = (x: number, y: number) => { if (y > x && p.doc.textBetween(x, y).trim()) out.push([x, y]); };
  p.doc.nodesBetween(a, b, (n, pos) => {
    if (n.type === N.note || n.type === N.margin_note) return false;
    if (!n.isTextblock) return true;
    const s = Math.max(pos + 1, a), e = Math.min(pos + 1 + n.content.size, b);
    add(s, Math.min(e, from));
    add(Math.max(s, to), e);
    return false;
  });
  return out;
}
