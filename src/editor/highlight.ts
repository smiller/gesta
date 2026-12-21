/* the document flattened as the index's rows were, so a link's place
   counts over the same text (pin: highlight.test › what selectionLink
   minted, findHit lands on) */
import type { Node } from "prosemirror-model";
import { Plugin, PluginKey, TextSelection, type Command, type EditorState, type Transaction } from "prosemirror-state";
import { Decoration, DecorationSet, type EditorView } from "prosemirror-view";
import { flattenDoc, flatRange } from "../model/flatten.ts";
import { linkHits, linkNeedle, searchFold } from "../store/search.ts";

export function findHit(doc: Node, query: string, nth: number): { from: number; to: number } | null {
  const flat = flattenDoc(doc);
  const hits = linkHits(searchFold(flat.text), query, nth + 1);
  if (nth >= hits.length) return null;
  return flatRange(flat, hits[nth], linkNeedle(query).length);
}
/* NO SCROLL HERE: the selection's box is not yet where it will be a frame
   after the mount, and a scroll here landed a reference link into Paradise
   Lost 1.254 at the top of the book (pin: reference paste › a link deep
   into a long entry followed) */
export function highlightIn(view: EditorView, query: string, nth: number): boolean {
  const hit = findHit(view.state.doc, query, nth);
  if (!hit) return false;
  view.focus();
  view.dispatch(jumpTo(view.state, hit.from, hit.to, !view.editable));
  return true;
}
/* the jump's selection, until anything else moves the selection or the text:
   Escape takes back only a selection a reader did not make. `drawn` marks
   the hit itself, for a view that is not editable and so draws no
   selection (pin: highlight.test › a drawn jump) */
interface Jump { from: number; to: number; drawn?: boolean }
const jumpKey = new PluginKey<Jump | null>("jump");
export function jumpTo(state: EditorState, from: number, to: number, drawn = false): Transaction {
  return state.tr.setSelection(TextSelection.create(state.doc, from, to)).setMeta(jumpKey, drawn ? { from, to, drawn } : { from, to });
}
const selects = (state: EditorState, hit: { from: number; to: number }): boolean => state.selection.from === hit.from && state.selection.to === hit.to;
export const escapeJump: Command = (state, dispatch) => {
  const hit = jumpKey.getState(state);
  if (!hit || !selects(state, hit)) return false;
  dispatch?.(state.tr.setSelection(TextSelection.create(state.doc, hit.to)));
  return true;
};
export const jump = new Plugin<Jump | null>({
  key: jumpKey,
  state: {
    init: () => null,
    apply: (tr, was) => (tr.getMeta(jumpKey) as Jump | undefined) ?? (tr.docChanged || tr.selectionSet ? null : was),
  },
  props: {
    decorations: (state) => {
      const hit = jumpKey.getState(state);
      return hit?.drawn ? DecorationSet.create(state.doc, [Decoration.inline(hit.from, hit.to, { class: "jump-hit" })]) : null;
    },
  },
});
