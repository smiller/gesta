import { Plugin, PluginKey, Selection, TextSelection } from "prosemirror-state";
import { Decoration, DecorationSet, type EditorView } from "prosemirror-view";
import type { Node, ResolvedPos } from "prosemirror-model";
import { schema } from "../model/schema.ts";
import { measurePass } from "./measurePass.ts";

const N = schema.nodes;

/* a row as measured with no waits on it, from the block's first row:
   `english` the height of a sentence starting there, `clears` a note */
export interface DualRow { top: number; english: number | null; clears: boolean }

/* where the English runs long the Latin waits: a row with English, or a
   note, starts no higher than the sentence above ends, and the block's
   foot leaves room for the last one. An overlap under a pixel is the
   layout's rounding: waited, it came and went between runs as a 1px gap
   (MEASURED); a pixel or more rounds up (pin: dualLanguage.test › an
   overlap under a pixel) */
export function dualWaits(rows: DualRow[], end: number): { margins: number[]; foot: number } {
  let shift = 0, english = -Infinity;
  const margins = rows.map((r) => {
    if (r.english == null && !r.clears) return 0;
    const top = r.top + shift;
    const wait = english - top >= 1 ? Math.ceil(english - top) : 0;
    shift += wait;
    if (r.english != null) english = top + wait + r.english;
    return wait;
  });
  const over = english - (end + shift);
  return { margins, foot: over >= 1 ? Math.ceil(over) : 0 };
}

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const superscript = (n: string): string => [...n].map((d) => SUPERSCRIPT[+d]).join("");
const SUP_RUN = new RegExp(`[${SUPERSCRIPT}]+`, "g");

/* each note row's column, by the block's index: under the English where
   its number's mark stands in an English cell, under the Latin otherwise */
export function noteColumns(block: Node): Map<number, "latin" | "english"> {
  const english = new Set<string>();
  block.forEach((row) => {
    if (row.type === N.pair) for (const m of row.child(1).textContent.match(SUP_RUN) ?? []) english.add(m);
  });
  const out = new Map<number, "latin" | "english">();
  block.forEach((row, _, i) => {
    if (row.type !== N.note) return;
    const n = row.textContent.match(/^\s*\[(\d+)\]/);
    out.set(i, n && english.has(superscript(n[1])) ? "english" : "latin");
  });
  return out;
}

/* where an arrow goes from an English cell's edge, by the block's index:
   `stops` the rows standing in the English column, a sentence or a note
   under it; from the last or the first, out of the block (pin:
   dualLanguage.test › the arrows move down the English column) */
export function englishStop(stops: boolean[], at: number, dir: "up" | "down"): number | "out" {
  const step = dir === "down" ? 1 : -1;
  for (let i = at + step; i >= 0 && i < stops.length; i += step) if (stops[i]) return i;
  return "out";
}

/* ---------- the DOM side ---------- */
function dualBlocks(view: EditorView): { node: Node; dom: HTMLElement }[] {
  const out: { node: Node; dom: HTMLElement }[] = [];
  view.state.doc.descendants((n, pos) => {
    if (n.isTextblock) return false;
    if (n.type !== N.verse) return true;
    const dom = n.attrs.dual ? view.nodeDOM(pos) : null;
    if (dom instanceof HTMLElement) out.push({ node: n, dom });
    return false;
  });
  return out;
}

/* a wait is space added, never a margin replaced: a row takes it as padding,
   which no margin collapses into, and a note as margin on top of its own,
   read with the waits off — written as the margin, it replaced the note's
   1.2em and the English still overlapped it. A margin-note drawn in the
   margin stands outside the rows and is no row here, nor is a skipped
   line number; a margin-note drawn in the text waits as a note does. The foot is padding on the last row: a margin there
   collapsed through the block into the next fence's (pin: dual-language ›
   dual-language in Ovid) (pin: dualLanguage.test › a margin-note drawn in
   the text) */
export const isDualRow = (el: HTMLElement): boolean => !el.classList.contains("vskip") && !(el.classList.contains("margin-note") && el.classList.contains("in-margin"));
export const waitsAsNote = (el: HTMLElement): boolean => el.classList.contains("note") || el.classList.contains("margin-note");
const rowsOf = (b: HTMLElement): HTMLElement[] => [...b.children].filter((c): c is HTMLElement => c instanceof HTMLElement && isDualRow(c));
const isNote = waitsAsNote;
function clear(el: HTMLElement): void {
  if (isNote(el)) el.style.marginTop = "";
  else { el.style.paddingTop = ""; el.style.paddingBottom = ""; }
}

/* ONE WRITE, THEN EVERY READ, THEN THE WRITES: every wait comes off, the
   rows are read against that, and the answers go on, inside one call, so
   no frame is painted between; a reader's place is held across it, the
   rows above it moving while the waits are off. A block whose node, width
   and English column are those of its last pass keeps its waits: the
   column moves with the entry's split while the block's width stands */
const placed = new WeakMap<HTMLElement, { node: Node; width: string }>();
const widthOf = (dom: HTMLElement): string => dom.clientWidth + " " + (dom.querySelector<HTMLElement>(":scope > .vpair > .vcell + .vcell")?.clientWidth ?? 0);
function changedBlocks(view: EditorView): { node: Node; dom: HTMLElement; width: string }[] {
  return dualBlocks(view).map((b) => ({ ...b, width: widthOf(b.dom) })).filter(({ node, dom, width }) => {
    const was = placed.get(dom);
    return !was || was.node !== node || was.width !== width;
  });
}
const englishHeight = (el: HTMLElement): number | null =>
  (el.classList.contains("vpair") ? (el.children[1] as HTMLElement | undefined)?.scrollHeight ?? null : null);
const ownMargin = (el: HTMLElement): number => (isNote(el) ? parseFloat(getComputedStyle(el).marginTop) || 0 : 0);
function readWaits(dom: HTMLElement) {
  const els = rowsOf(dom);
  if (!els.length) return null;
  const base = els[0].getBoundingClientRect().top;
  const rows: DualRow[] = els.map((el) => ({ top: el.getBoundingClientRect().top - base, english: englishHeight(el), clears: isNote(el) }));
  return { els, own: els.map(ownMargin), ...dualWaits(rows, els[els.length - 1].getBoundingClientRect().bottom - base) };
}
type Waits = NonNullable<ReturnType<typeof readWaits>>;
function writeWait(a: Waits, i: number, m: number): void {
  if (isNote(a.els[i])) a.els[i].style.marginTop = a.own[i] + m + "px";
  else a.els[i].style.paddingTop = m + "px";
}
function writeWaits(a: Waits): void {
  a.margins.forEach((m, i) => { if (m) writeWait(a, i, m); });
  const last = a.els[a.els.length - 1];
  if (a.foot && !isNote(last)) last.style.paddingBottom = a.foot + "px";
}
function place(view: EditorView): void {
  const blocks = changedBlocks(view);
  if (!blocks.length) return;
  const scroller = document.scrollingElement || document.documentElement;
  const held = scroller.scrollTop;
  for (const { dom } of blocks) for (const r of rowsOf(dom)) clear(r);
  const answers = blocks.map(({ dom }) => readWaits(dom));
  answers.forEach((a, k) => {
    if (a) writeWaits(a);
    placed.set(blocks[k].dom, { node: blocks[k].node, width: blocks[k].width });
  });
  scroller.scrollTop = held;
}

/* the columns a block's notes stand under, kept per block node: a block no
   edit touched is the same node, and its notes are not read again */
const columns = new WeakMap<Node, Map<number, "latin" | "english">>();
function columnsOf(n: Node): Map<number, "latin" | "english"> {
  let cols = columns.get(n);
  if (!cols) { cols = noteColumns(n); columns.set(n, cols); }
  return cols;
}
const notesKey = new PluginKey<DecorationSet>("dualNotes");
function noteDecorations(doc: Node): DecorationSet {
  const decos: Decoration[] = [];
  doc.descendants((n, pos) => {
    if (n.isTextblock) return false;
    if (n.type !== N.verse) return true;
    if (!n.attrs.dual) return false;
    const cols = columnsOf(n);
    let at = pos + 1;
    n.forEach((row, _, i) => {
      if (cols.get(i) === "english") decos.push(Decoration.node(at, at + row.nodeSize, { class: "dl-english" }));
      at += row.nodeSize;
    });
    return false;
  });
  return DecorationSet.create(doc, decos);
}

/* the caret at a stop of a dual-language block standing at `pos`: a
   sentence's start going down, its end going up; a note's first or last
   text. Out of the block it goes on in the English of a dual-language block
   beside it, and anywhere else is the editor's own */
interface Stand { block: Node; pos: number }
const isDual = (n: Node | null): n is Node => n?.type === N.verse && !!n.attrs.dual;
function stopIn(doc: Node, at: Stand, i: number | "out", dir: "up" | "down"): Selection | null {
  if (i !== "out") return stopAt(doc, at, i, dir);
  return dir === "down" ? stopBelow(doc, at) : stopAbove(doc, at);
}
function stopBelow(doc: Node, { block, pos }: Stand): Selection | null {
  const $at = doc.resolve(pos + block.nodeSize), next = $at.nodeAfter;
  return isDual(next) ? stopIn(doc, { block: next, pos: $at.pos }, englishStop(englishStops(next), -1, "down"), "down") : Selection.findFrom($at, 1, true);
}
function stopAbove(doc: Node, { pos }: Stand): Selection | null {
  const next = doc.resolve(pos).nodeBefore;
  return isDual(next) ? stopIn(doc, { block: next, pos: pos - next.nodeSize }, englishStop(englishStops(next), next.childCount, "up"), "up") : null;
}
function stopAt(doc: Node, { block, pos }: Stand, i: number, dir: "up" | "down"): Selection | null {
  let row = pos + 1;
  for (let k = 0; k < i; k++) row += block.child(k).nodeSize;
  const node = block.child(i);
  if (node.type === N.pair) {
    const cell = row + 1 + node.child(0).nodeSize + 1;
    return TextSelection.create(doc, dir === "down" ? cell : cell + node.child(1).content.size);
  }
  return dir === "down" ? Selection.findFrom(doc.resolve(row + 1), 1, true) : Selection.findFrom(doc.resolve(row + node.nodeSize - 1), -1, true);
}
function englishStops(block: Node): boolean[] {
  const cols = columnsOf(block);
  const stops: boolean[] = [];
  block.forEach((row, _, i) => { stops.push(row.type === N.pair || cols.get(i) === "english"); });
  return stops;
}

function englishAt($head: ResolvedPos): (Stand & { row: number }) | null {
  const cell = $head.depth;
  if (cell < 3 || $head.node(cell - 1).type !== N.pair) return null;
  const block = $head.node(cell - 2);
  if ($head.index(cell - 1) !== 1 || !isDual(block)) return null;
  return { block, pos: $head.before(cell - 2), row: $head.index(cell - 2) };
}
/* ArrowDown on an English sentence's last line goes to what stands below it
   in the English column, and ArrowUp on its first line to what stands above:
   the next cell in the document is the next row's Latin, which stands above
   the caret beside a long sentence (pin: dual-language › ArrowDown from a
   sentence's last line) (pin: dual-language › ArrowDown from a block's last
   sentence) */
function englishCaret(view: EditorView, dir: "up" | "down"): boolean {
  const { $head, empty } = view.state.selection;
  const at = empty ? englishAt($head) : null;
  if (!at || !view.endOfTextblock(dir)) return false;
  const to = stopIn(view.state.doc, at, englishStop(englishStops(at.block), at.row, dir), dir);
  if (!to) return false;
  view.dispatch(view.state.tr.setSelection(to).scrollIntoView());
  return true;
}

const modified = (e: KeyboardEvent): boolean => e.shiftKey || e.altKey || e.metaKey || e.ctrlKey;
const ARROW_DIRS = new Map<string, "up" | "down">([["ArrowDown", "down"], ["ArrowUp", "up"]]);
export function dualLanguage(): Plugin[] {
  return [
    new Plugin({ key: new PluginKey("dualWaits"), view: measurePass(place) }),
    new Plugin<DecorationSet>({
      key: notesKey,
      state: { init: (_, s) => noteDecorations(s.doc), apply: (tr, was) => (tr.docChanged ? noteDecorations(tr.doc) : was) },
      props: {
        decorations: (s) => notesKey.getState(s),
        handleKeyDown: (view, e) => {
          const dir = modified(e) ? undefined : ARROW_DIRS.get(e.key);
          return dir ? englishCaret(view, dir) : false;
        },
      },
    }),
  ];
}
