/* a dropped link that leaves its paragraph empty takes the paragraph with
   it (pin: links.test › drops links, and an emptied paragraph with them) */
import type { Mark, Node } from "prosemirror-model";
import { Transform } from "prosemirror-transform";
import { parseMarkdown } from "../model/parse.ts";
import { serializeMarkdown } from "../model/serialize.ts";
import { schema } from "../model/schema.ts";

export interface LinkRun { href: string; text: string; from: number; to: number; kept?: true }
const extends_ = (open: LinkRun | null, m: Mark | undefined | null, pos: number): boolean => !!m && !!open && open.href === m.attrs.href && open.to === pos;
export function linkRuns(doc: Node): LinkRun[] {
  const runs: LinkRun[] = [];
  const link = schema.marks.link;
  let open: LinkRun | null = null;
  function word(n: Node, pos: number, text: string): void {
    const m = link.isInSet(n.marks);
    if (extends_(open, m, pos)) { open!.text += text; open!.to = pos + n.nodeSize; return; }
    open = m ? { href: m.attrs.href as string, text, from: pos, to: pos + n.nodeSize } : null;
    if (open) runs.push(open);
  }
  /* a picture or a page label is content, not the link's words: its link goes
     or moves, and it stays (pin: links.test › a picture stays) */
  function content(n: Node, pos: number): void {
    const m = link.isInSet(n.marks);
    open = null;
    if (m) runs.push({ href: m.attrs.href as string, text: "", from: pos, to: pos + n.nodeSize, kept: true });
  }
  doc.descendants((n, pos) => {
    if (n.isText) word(n, pos, n.text!);
    else if (n.type === schema.nodes.hard_break) word(n, pos, "\n");
    else content(n, pos);
  });
  return runs;
}
export type Visit = (run: LinkRun) => { href?: string; text?: string; remove?: true } | null;
/* null when nothing changed, so nothing is written (pin: links.test ›
   returns null for an unparseable text, and keeps the surrounding markdown
   byte for byte) */
export function rewriteLinks(md: string, visit: Visit): string | null {
  let doc: Node;
  try { doc = parseMarkdown(md); } catch { return null; }
  return rewriteDoc(doc, visit);
}
export function rewriteDoc(doc: Node, visit: Visit): string | null {
  const tr = new Transform(doc);
  let changed = false;
  /* in reverse, so an edit never moves a run still to be visited */
  for (const run of linkRuns(doc).reverse()) {
    const change = visit(run);
    if (!change) continue;
    changed = true;
    if (change.remove) removeRun(tr, run);
    else relink(tr, run, change);
  }
  return changed ? serializeMarkdown(tr.doc) : null;
}
const LISTS = new Set([schema.nodes.list_item, schema.nodes.bullet_list, schema.nodes.ordered_list]);
function emptiedBy(run: LinkRun, parent: Node, start: number): boolean {
  const beside = [parent.content.cut(0, run.from - start), parent.content.cut(run.to - start)];
  return parent.type === schema.nodes.paragraph && beside.every((f) => f.content.every((n) => n.type === schema.nodes.hard_break));
}
function removeRun(tr: Transform, run: LinkRun): void {
  if (run.kept) { tr.removeMark(run.from, run.to, schema.marks.link); return; }
  const $from = tr.doc.resolve(run.from);
  if (!emptiedBy(run, $from.parent, $from.start())) { tr.delete(run.from, run.to); return; }
  let depth = $from.depth;
  while (LISTS.has($from.node(depth - 1).type) && $from.node(depth - 1).childCount === 1) depth--;
  tr.delete($from.before(depth), $from.after(depth));
}
function relink(tr: Transform, run: LinkRun, change: { href?: string; text?: string }): void {
  const text = change.text ?? run.text;
  const mark = schema.marks.link.create({ href: change.href ?? run.href });
  /* the words kept, the link's mark alone moved: rebuilt, a label part
     italic took its first piece's marks throughout (pin: links.test ›
     keeps the marks inside a hand-written label) */
  if (text === run.text) { tr.removeMark(run.from, run.to, schema.marks.link).addMark(run.from, run.to, mark); return; }
  const other = tr.doc.resolve(run.from).nodeAfter?.marks.filter((m) => m.type !== schema.marks.link) || [];
  tr.replaceWith(run.from, run.to, schema.text(text, [...other, mark]));
}
