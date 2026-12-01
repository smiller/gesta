/* THE FORM IS A CLASS ON THE NOTE'S OWN NODE, never a decoration: the
   margin form is the same editable node, so the caret stays in it across
   a change of form (pin: margin-note › narrowed to 1000px, typed on) */
import { Plugin, PluginKey } from "prosemirror-state";
import { measurePass } from "./measurePass.ts";
import { menuAreaWidth } from "./menuArea.ts";

/* em of the host's text; 2.2 of gap and 2.4 for the line numbers (pin:
   margins.test › the margin form's width) */
const REACH = 4.6;
/* em of the note's own text */
const WIDEST = 15;
const NARROWEST = 10;
/* px between a pushed note and the one above it */
const CLEAR = 4;

/* the width to a tenth of the note's em; null is the form in the text */
export function marginWidth(room: number, hostFont: number, noteFont: number): number | null {
  const w = Math.min(WIDEST, Math.floor(((room - REACH * hostFont) / noteFont) * 10) / 10);
  return w >= NARROWEST ? w : null;
}

/* px from where the note would stand in the text, the host's content edge,
   to where its right edge stands the reach left of the host's own edge */
export function marginShift(width: number, hostFont: number, noteFont: number, inset: number): number {
  return -(inset + REACH * hostFont + width * noteFont);
}

/* a box of no height is a note not drawn */
export function pushes(boxes: { top: number; height: number }[]): number[] {
  let floor = -Infinity;
  return boxes.map((b) => {
    if (!b.height) return 0;
    const push = Math.max(0, floor - b.top);
    floor = b.top + push + b.height + CLEAR;
    return push;
  });
}

/* ---------- the DOM side ---------- */

const prop = (n: HTMLElement, name: string): string => n.style.getPropertyValue(name);
function write(n: HTMLElement, name: string, value: string): void {
  if (prop(n, name) === value) return;
  if (value) n.style.setProperty(name, value);
  else n.style.removeProperty(name);
}

/* written only where a value differs, so a keystroke that moves no note
   invalidates nothing */
interface Host { left: number; font: number; inset: number }
interface Form { w: string; x: string }
function measureHost(el: HTMLElement): Host {
  const cs = getComputedStyle(el);
  return { left: el.getBoundingClientRect().left, font: parseFloat(cs.fontSize), inset: parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth) };
}
/* a card in a grid can have a neighbour to its left; a prose block's note
   reads above its row, its two columns leaving no line to stand level with
   (pin: margin-note › margin-notes between paragraphs, in a grid and in prose at 1500px) */
export const heldInText = (n: { closest(sel: string): unknown }): boolean => !!n.closest(".grid, .prose");
function noteForm(n: HTMLElement, hostOf: (el: HTMLElement) => Host): Form | null {
  if (heldInText(n)) return null;
  const host = hostOf(n.parentElement!), noteFont = parseFloat(getComputedStyle(n).fontSize);
  const w = marginWidth(host.left - menuAreaWidth(), host.font, noteFont);
  return w == null ? null : { w: w + "em", x: marginShift(w, host.font, noteFont, host.inset) + "px" };
}
function writeForm(n: HTMLElement, f: Form | null): void {
  n.classList.toggle("in-margin", !!f);
  write(n, "--mn-w", f ? f.w : "");
  write(n, "--mn-x", f ? f.x : "");
  if (!f) write(n, "--mn-push", "");
}
function place(root: HTMLElement): void {
  /* a closed section's note has no box to measure */
  const notes = Array.from(root.querySelectorAll<HTMLElement>("div.margin-note")).filter((n) => !n.closest(".folded"));
  if (!notes.length) return;
  const hosts = new Map<HTMLElement, Host>();
  const hostOf = (el: HTMLElement): Host => {
    let h = hosts.get(el);
    if (!h) hosts.set(el, h = measureHost(el));
    return h;
  };
  const forms = notes.map((n) => noteForm(n, hostOf));
  notes.forEach((n, i) => writeForm(n, forms[i]));
  const inMargin = notes.filter((_, i) => forms[i]);
  const boxes = inMargin.map((n) => {
    const r = n.getBoundingClientRect();
    return { top: r.top - (parseFloat(prop(n, "--mn-push")) || 0), height: r.height };
  });
  pushes(boxes).forEach((p, i) => write(inMargin[i], "--mn-push", p ? p + "px" : ""));
}

export function marginNotes(): Plugin {
  return new Plugin({ key: new PluginKey("margins"), view: measurePass((view) => place(view.dom)) });
}
