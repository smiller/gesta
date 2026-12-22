// The blank-row step's reading under the root the text sits in: where the
// caret is, the first blank row's box and drawn caret, the first verse's
// first two rows.
import type { Page } from "../heliumPage.ts";

/* runs in the page, so all it uses is inside it */
function readRows(root: string) {
  const s = getSelection()!, a = s.anchorNode;
  const el = a instanceof Element ? a : a?.parentElement;
  const around = (selector: string) => el?.closest(selector)?.textContent;
  const verse = document.querySelector(root + " .vrow")?.parentElement;
  return {
    blanks: [...document.querySelectorAll(root + " .vgap")].map((g) => ({ selected: g.classList.contains("ProseMirror-selectednode"), box: getComputedStyle(g).outlineStyle, drawn: getComputedStyle(g, "::before").content !== "none" })),
    held: around(".vgap"),
    row: around(".vrow, .vgap"),
    offset: s.anchorOffset,
    rows: [...verse?.children ?? []].slice(0, 2).map((c) => ({ gap: c.classList.contains("vgap"), text: c.textContent ?? "" })),
  };
}
type Rows = ReturnType<typeof readRows>;
function caretIn({ held, blanks, row, offset }: Rows): string {
  if (held === "" || blanks.at(0)?.selected) return "on the blank row";
  return row === undefined ? "none" : "…" + row.slice(0, offset).slice(-12) + "|";
}
const rowText = ({ gap, text }: Rows["rows"][number]): string => (gap && !text ? "(blank)" : text.slice(0, 24));

export const blankRowReader = (root: string) => async (page: Page) => {
  const seen = await page.evaluate(readRows, root);
  const { box, drawn } = seen.blanks.at(0) ?? { box: null, drawn: null };
  return { caret: caretIn(seen), box, drawn, rows: seen.rows.map(rowText) };
};
