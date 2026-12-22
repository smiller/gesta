import type { Command, EditorState, Plugin, Transaction } from "prosemirror-state";
import { TextSelection } from "prosemirror-state";
import { keymap } from "prosemirror-keymap";
import { schema } from "../model/schema.ts";
import { markdownTab } from "./markdownKeys.ts";
import type { Said } from "../model/alertText.ts";

export const exitCodeBlock: Command = (state, dispatch) => {
  const { $from, empty } = state.selection;
  if (!empty || $from.parent.type !== schema.nodes.code_block) return false;
  const text = $from.parent.textContent;
  if ($from.parentOffset !== text.length || !text.endsWith("\n")) return false;
  if (dispatch) {
    const after = $from.after();
    const tr = state.tr.delete($from.pos - 1, $from.pos);
    const at = tr.mapping.map(after);
    tr.insert(at, schema.nodes.paragraph.create());
    tr.setSelection(TextSelection.create(tr.doc, at + 1)).scrollIntoView();
    dispatch(tr);
  }
  return true;
};
interface CodeBlock { start: number; text: string }
/* the block both ends of the selection stand in, or null */
function codeBlockAt(state: EditorState): CodeBlock | null {
  const { $from, $to } = state.selection;
  if ($from.parent.type !== schema.nodes.code_block || !$from.sameParent($to)) return null;
  return { start: $from.start(), text: $from.parent.textContent };
}
function runWhile(most: number, same: (i: number) => boolean): number {
  let n = 0;
  while (n < most && same(n)) n++;
  return n;
}
function changedPart(was: string, now: string): { from: number; to: number; text: string } {
  const shorter = Math.min(was.length, now.length);
  const head = runWhile(shorter, (i) => was[i] === now[i]);
  const tail = runWhile(shorter - head, (i) => was[was.length - 1 - i] === now[now.length - 1 - i]);
  return { from: head, to: was.length - tail, text: now.slice(head, now.length - tail) };
}
/* each changed line's own span replaced, last first, so a position
   elsewhere in the block maps through the change
   (pin: editor.test › Tab in a code block changes only the touched lines) */
function replaceLines(tr: Transaction, block: CodeBlock, value: string): void {
  const was = block.text.split("\n"), now = value.split("\n");
  let at = block.start + block.text.length;
  for (let i = was.length - 1; i >= 0; i--) {
    at -= was[i].length;
    const { from, to, text } = changedPart(was[i], now[i]);
    if (text) tr.insertText(text, at + from, at + to);
    else if (to > from) tr.delete(at + from, at + to);
    at -= 1;
  }
}
/* Tab over the block's text alone: a selection spilling out of the block is
   not the block's, and Shift-Tab with nothing to take is left to the browser */
export const codeTab = (shift: boolean, raise?: (s: Said) => void): Command => (state, dispatch) => {
  const block = codeBlockAt(state);
  if (!block) return false;
  const { from, to } = state.selection;
  const out = markdownTab(block.text, from - block.start, to - block.start, shift);
  if (!out) return false;
  if ("refuse" in out) { raise?.(out.refuse); return true; }
  if (dispatch) {
    const tr = state.tr;
    replaceLines(tr, block, out.value);
    dispatch(tr.setSelection(TextSelection.create(tr.doc, block.start + out.start, block.start + out.end)).scrollIntoView());
  }
  return true;
};
/* ⌘A takes the block first, so Tab has a whole block to indent; a press
   over the whole block already, or in an empty one, is the page's */
export const selectCodeBlock: Command = (state, dispatch) => {
  const block = codeBlockAt(state);
  if (!block || !block.text) return false;
  const end = block.start + block.text.length;
  if (state.selection.from === block.start && state.selection.to === end) return false;
  dispatch?.(state.tr.setSelection(TextSelection.create(state.doc, block.start, end)));
  return true;
};
export function codeKeymap(raise?: (s: Said) => void): Plugin {
  return keymap({ Enter: exitCodeBlock, Tab: codeTab(false, raise), "Shift-Tab": codeTab(true, raise), "Mod-a": selectCodeBlock });
}
