import { entryKey, tagParts, splitKey, under } from "./keys.ts";
import { firstHeading } from "./headings.ts";
import { childrenOf, registered } from "./lists.ts";
import { entryFile, onDisk, type EntryFile } from "./names.ts";
import { imageRefs, imageLinks, shownPictures } from "./pictures.ts";
import { destination, serializeMarkdown } from "../model/serialize.ts";
import { parseMarkdown } from "../model/parse.ts";
import { schema } from "../model/schema.ts";
import { Transform } from "prosemirror-transform";
import { said, type Said } from "../model/alertText.ts";

/* `moves` every key that changes its name, the root included; `twins` a
   sub-entry the place already holds by its title, which is deleted and whose
   links go to the one there; `into` that the place is an entry already,
   whose text the root's joins */
export interface MovePlan { moves: Record<string, string>; twins: Record<string, string>; into: boolean }

/* a twin is told by its title, its key being free to differ (the same essay
   filed under two dates); a twin with sub-entries of its own refuses, having
   nowhere to put them (pin: move.test › a twin with sub-entries of its own refuses) */
interface MoveCtx { cache: Record<string, string>; keys: string[]; from: string; to: string; there(key: string): string | undefined }
type Refusal = { refuse: Said };
function placeRefusal(c: MoveCtx): Said | null {
  if (under(c.to, c.from)) return said("moveUnderItself");
  const [ns, tag] = splitKey(c.to);
  const parent = tagParts(tag || "").parent;
  if (parent !== null && !registered(c.keys, ns, parent)) return said("nothingToMoveUnder", { at: entryKey(ns, parent) });
  return null;
}
function titlesThere(c: MoveCtx): Record<string, string> {
  const there: Record<string, string> = Object.create(null);
  for (const leaf of childrenOf(c.keys, c.to)) {
    const h = firstHeading(c.cache[entryKey(c.to, leaf)] || "");
    if (h && !(h in there)) there[h] = entryKey(c.to, leaf);
  }
  return there;
}
const sameTwin = (cache: Record<string, string>, k: string, same: string, h: string): boolean =>
  !(cache[k] || "").trim() || (!!h && firstHeading(cache[same]) === h);
function twinOf(c: MoveCtx, leaf: string, there: Record<string, string>): string | undefined {
  const k = entryKey(c.from, leaf), h = firstHeading(c.cache[k] || ""), same = c.there(entryKey(c.to, leaf));
  if (same !== undefined && sameTwin(c.cache, k, same, h)) return same;
  return h ? there[h] : undefined;
}
const hasSubEntries = (keys: string[], k: string): boolean => keys.some((x) => x !== k && under(x, k));
function findTwins(c: MoveCtx): { twins: Record<string, string> } | Refusal {
  const twins: Record<string, string> = Object.create(null);
  if (!(c.to in c.cache)) return { twins };
  const there = titlesThere(c);
  for (const leaf of childrenOf(c.keys, c.from)) {
    const twin = twinOf(c, leaf, there), k = entryKey(c.from, leaf);
    if (!twin) continue;
    if (hasSubEntries(c.keys, k)) return { refuse: said("thereAlreadyWithSubs", { name: firstHeading(c.cache[k] || "") || leaf }) };
    twins[k] = twin;
  }
  return { twins };
}
function movesOf(c: MoveCtx, twins: Record<string, string>): { moves: Record<string, string> } | Refusal {
  const moves: Record<string, string> = Object.create(null);
  for (const k of c.keys.filter((x) => under(x, c.from) && !(x in twins))) {
    const dest = c.to + k.slice(c.from.length);
    const at = k === c.from ? undefined : c.there(dest);
    if (at !== undefined) return { refuse: said("thereAlready", { at }) };
    moves[k] = dest;
  }
  return { moves };
}
/* the entry a key would share a file with, itself or one in other capitals,
   what is moving left out (pin: move.test › an entry changing its own
   capitals) */
function thereBut(keys: string[], from: string): (key: string) => string | undefined {
  const exact = new Set(keys), any = new Map(keys.filter((k) => !under(k, from)).map((k) => [onDisk(k), k]));
  return (key) => (exact.has(key) ? key : any.get(onDisk(key)));
}
export function movePlan(cache: Record<string, string>, from: string, to: string): MovePlan | Refusal {
  const keys = Object.keys(cache), c: MoveCtx = { cache, keys, from, to, there: thereBut(keys, from) };
  const refusal = placeRefusal(c);
  if (refusal) return { refuse: refusal };
  const found = findTwins(c);
  if ("refuse" in found) return found;
  const planned = movesOf(c, found.twins);
  if ("refuse" in planned) return planned;
  return { moves: planned.moves, twins: found.twins, into: to in cache };
}

export const placeIn = (plan: MovePlan, from: string) => (key: string): string =>
  plan.twins[key] ?? plan.moves[key] ?? plan.moves[from] + key.slice(from.length);
export function withHeading(md: string, name: string): string | null {
  if (firstHeading(md)) return null;
  return "# " + name + "\n" + (md.trim() ? "\n" + md : "");
}
export function joined(there: string, moved: string): string {
  if (!moved.trim()) return there;
  if (!there.trim()) return moved;
  return there.replace(/\s+$/, "") + "\n\n" + moved.replace(/^\s+/, "");
}

const IMG = /^(.*)-img-(\d+)(\.\w+)$/;
/* every picture the text names, old name to new: one named for its entry,
   by the whole path or by the entry's own name, takes the new entry's in the
   same form; into a text that names pictures already, the moved are numbered
   past the highest of them (pin:
   move.test › into an entry whose text names pictures already) */
function highestTaken(taken: string[], stems: string[]): number {
  let n = 0;
  for (const t of taken) {
    const m = IMG.exec(t);
    if (m && stems.includes(m[1])) n = Math.max(n, +m[2]);
  }
  return n;
}
export function pictureNames(from: string, to: string, md: string, taken: string[]): Record<string, string> {
  const [a, b] = [splitKey(from), splitKey(to)].map(([d, t]) => entryFile(d, t));
  return pictureNamesBetween(a, b, md, taken);
}
export function pictureNamesBetween(a: EntryFile, b: EntryFile, md: string, taken: string[]): Record<string, string> {
  const stems: [string, string][] = [[a.flatBase, b.flatBase], [a.base, b.base]];
  let n = highestTaken(taken, [b.flatBase, b.base]);
  const out: Record<string, string> = Object.create(null);
  const number = (m: RegExpExecArray): string => (taken.length ? String(++n) : m[2]);
  for (const src of imageRefs(md)) out[src] = renamedPicture(src, stems, number);
  return out;
}
function renamedPicture(src: string, stems: [string, string][], number: (m: RegExpExecArray) => string): string {
  const m = IMG.exec(src);
  const pair = m && stems.find(([old]) => old === m[1]);
  return pair ? pair[1] + "-img-" + number(m!) + m![3] : src;
}
/* each picture renamed where its address is written, the rest of the text as
   it was, a title included, picture syntax shown in code left alone; which
   pictures there are is read by parsing, and where an address cannot be found
   as written the document is written anew, so no picture is left under a name
   gone (pin: move.test › each picture renamed where its address is written)
   (pin: move.test › picture syntax shown in code) */
export function renamePictures(md: string, names: Record<string, string>): string {
  if (!Object.keys(names).some((k) => names[k] !== k)) return md;
  const before = shownPictures(md);
  if (!before) return renameBySyntax(md, names);
  const code = codeSpans(md);
  const inCode = (at: number): boolean => code.some(([from, to]) => at >= from && at < to);
  const text = md.replace(imageLinks(), (all, s: string, at: number) => (inCode(at) ? all : renamedLink(all, s, names)));
  if (allRenamed(before, shownPictures(text), names)) return text;
  return renameInDocument(md, names);
}
const allRenamed = (before: string[], after: string[] | null, names: Record<string, string>): boolean =>
  !!after && after.length === before.length && after.every((s, i) => s === (names[before[i]] ?? before[i]));
function renameInDocument(md: string, names: Record<string, string>): string {
  const doc = parseMarkdown(md), tr = new Transform(doc);
  doc.descendants((n, pos) => {
    const src = String(n.attrs.src);
    if (n.type === schema.nodes.image && names[src]) tr.setNodeMarkup(pos, null, { ...n.attrs, src: names[src] });
    return true;
  });
  return serializeMarkdown(tr.doc);
}
function renamedLink(all: string, s: string, names: Record<string, string>): string {
  const bare = s.charAt(0) === "<" ? s.slice(1, -1) : s;
  if (!(bare in names) || names[bare] === bare) return all;
  const cut = all.lastIndexOf("](" + s) + 2;
  return all.slice(0, cut) + destination(names[bare]) + all.slice(cut + s.length);
}
/* the stretches of a text that are code — a fence's lines, a backtick run */
const FENCE_SPAN = /^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\1[ \t]*$|(?![\s\S]))/gm;
const TICK_SPAN = /(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)/g;
const spanOf = (m: RegExpMatchArray): [number, number] => [m.index!, m.index! + m[0].length];
function codeSpans(md: string): [number, number][] {
  const out = [...md.matchAll(FENCE_SPAN)].map(spanOf);
  const inFence = (at: number): boolean => out.some(([f, t]) => at >= f && at < t);
  for (const m of md.matchAll(TICK_SPAN)) if (!inFence(m.index!)) out.push(spanOf(m));
  return out;
}
function renameBySyntax(md: string, names: Record<string, string>): string {
  return md.replace(imageLinks(), (all, s: string) => renamedLink(all, s, names));
}
