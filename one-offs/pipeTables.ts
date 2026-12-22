/* A TWO-COLUMN PIPE TABLE IS A TEXT BESIDE ITS TRANSLATION, made a verse
   block of pairs: the divider dropped, an empty row a stanza break, a
   column of line numbers the block's first number. Rows apart only by
   blank lines are one table, so a table broken up on its way in is read
   whole (pin: pipeTables.test › versePipeTables: numbered rows of three
   columns). What is not plainly that is left as it stands, with its reason
   (pin: pipeTables.test › versePipeTables: left as they are) */
import { parseMarkdown } from "../src/model/parse.ts";
import { escapeCell } from "../src/model/grammar.ts";
import type { Quoted, Referred } from "./bookshelfQuotes.ts";

const PREFIX = /^(\s*(?:>\s?)*)([^]*)$/;
const DIVIDER = /^\|?\s*:?-{3,}:?\s*(?:[|+]\s*:?-{3,}:?\s*)*\|?\s*$/;
const NUMBERED = /^\s*\d+\s*\|/;
const FENCE = /^\s*(?:>\s*)*(```|~~~)/;

const quote = (prefix: string): string => prefix.trim() ? prefix.trim() + " " : "";
const tabular = (rest: string): boolean => DIVIDER.test(rest) || rest.trim().startsWith("|") || NUMBERED.test(rest);
const cells = (rest: string): string[] =>
  rest.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
const words = (s: string): string => s.replace(/\s+/g, "");
const quoted = (text: string, q: string): string[] => text.split("\n").map((l) => l ? q + l : q.trimEnd());

type Row = { num?: number; left: string; right?: string } | "break";
export interface Table { line: number; before: string[]; after?: string[]; why?: string; shelf?: string; intro?: { before: string; after: string } }
const LABEL = /^(?:\d+|<<[^>]*>>|\d+(?:-\d+)+)?$/;
const OLD_LINK = /\[\[[^\]\s]+\]\[([^\]]+)\]\]/g;
/* the reference a table's lines make when they quote the bookshelf, null when
   they do not, or why they are not one; `line`, the table's first */
export type Refer = (lines: Quoted[], line: number) => Referred | { why: string } | null;
const NO_REFERENCE: Refer = () => null;

type Line = Exclude<Row, "break">;
type Why = { why: string };
/* a third column first is the lines' labels: a number, an anchor, a
   numbered place, or nothing (pin: pipeTables.test › versePipeTables: a
   first column labelling the lines) */
const labelled = (c: string[]): boolean => (c.length === 3 && LABEL.test(c[0])) || (c.length === 2 && /^\d+$/.test(c[0]) && !/^\d+$/.test(c[1]));
function rowOf(c: string[]): Line | Why {
  if (c.some((x) => /<img\b/i.test(x))) return { why: "a picture" };
  const lab = labelled(c);
  const rest = lab ? c.slice(1) : c;
  if (rest.length > 2) return { why: "more than two columns" };
  return { num: lab && /^\d+$/.test(c[0]) ? parseInt(c[0], 10) : undefined, left: rest[0], right: rest.length === 2 ? rest[1] : undefined };
}
function pushBreak(rows: Row[]): void {
  if (rows.length && rows[rows.length - 1] !== "break") rows.push("break");
}
function rowsOf(lines: string[]): Row[] | Why {
  const rows: Row[] = [];
  for (const l of lines.map((l) => PREFIX.exec(l)![2])) {
    /* a blank line only parts the pieces of one table; an empty row is the stanza break */
    if (DIVIDER.test(l) || !l.trim()) continue;
    const c = cells(l);
    const r: Row | Why = c.every((x) => !x) ? "break" : rowOf(c);
    if (r === "break") pushBreak(rows);
    else if ("why" in r) return r;
    else rows.push(r);
  }
  while (rows[rows.length - 1] === "break") rows.pop();
  return rows;
}
/* the block's first line number, or why its rows are not one block */
function firstNumber(lines: Line[]): number | Why {
  if (lines.length < 2) return { why: "a single row" };
  if (new Set(lines.map((r) => r.right === undefined)).size > 1) return { why: "pairs and single lines mixed" };
  const starts = new Set(lines.flatMap((r, i) => r.num === undefined ? [] : [r.num - i]));
  if (starts.size > 1) return { why: "its line numbers do not run on" };
  return starts.size ? [...starts][0] : 1;
}
function blockOf(rows: Row[], q: string, start: number): string[] {
  const body = rows.map((r) => r === "break" ? q.trimEnd() : q + escapeCell(r.left) + (r.right === undefined ? "" : " | " + escapeCell(r.right)));
  return [q + "::: verse" + (start > 1 ? " " + start : ""), ...body, q + ":::"];
}
/* the block must read back as the cells' own words */
function readsBack(out: string[], q: string, lines: Line[]): boolean {
  const read = parseMarkdown(out.map((l) => l.slice(q.length)).join("\n") + "\n").textContent;
  return words(read) === words(lines.map((r) => r.left + (r.right ?? "")).join(""));
}

/* the verse a run of table lines reads as, or why it is left */
function verse(lines: string[], q: string, refer: Refer, line: number): { out?: string[]; why?: string; shelf?: Referred } {
  const rows = rowsOf(lines);
  if ("why" in rows) return rows;
  const lines2 = rows.filter((r): r is Line => r !== "break");
  const start = firstNumber(lines2);
  if (typeof start !== "number") return start;
  const shelved = refer(lines2.map((r) => ({ left: r.left, right: r.right })), line);
  if (shelved && "text" in shelved) return { out: quoted(shelved.text, q), shelf: shelved };
  const out = blockOf(rows, q, start);
  if (!readsBack(out, q, lines2)) return { why: "the verse would read as other words" };
  return { out, why: shelved ? shelved.why : undefined };
}

/* the run: table lines, and blank lines between them, at one depth of quotation */
function runEnd(src: string[], first: number, q: string): number {
  let last = first;
  for (let j = first + 1; j < src.length; j++) {
    const [, prefix, rest] = PREFIX.exec(src[j])!;
    if (quote(prefix) !== q || FENCE.test(src[j])) break;
    if (tabular(rest)) last = j;
    else if (rest.trim()) break;
  }
  return last;
}

/* the old link introducing the quotation becomes the reference, its
   words kept, and the table the passage alone (pin: pipeTables.test ›
   versePipeTables: a table quoting the bookshelf after a line ending in
   an old link) */
function introduce(out: string[], shelf?: Referred): Table["intro"] {
  if (!shelf) return undefined;
  let k = out.length - 1;
  while (k >= 0 && !PREFIX.exec(out[k])![2].trim()) k--;
  const before = out[k] ?? "";
  const old = /:\s*$/.test(before) ? [...before.matchAll(OLD_LINK)].pop() : undefined;
  if (!old) return undefined;
  const after = before.slice(0, old.index) + "[" + old[1] + "](" + shelf.url + ")" + before.slice(old.index + old[0].length);
  out[k] = after;
  return { before, after };
}

export function versePipeTables(md: string, refer: Refer = NO_REFERENCE): { md: string; tables: Table[] } {
  const src = md.split("\n"), out: string[] = [], tables: Table[] = [];
  let fence = false;
  for (let i = 0; i < src.length; i++) {
    if (FENCE.test(src[i])) fence = !fence;
    const [, prefix, rest] = PREFIX.exec(src[i])!;
    if (fence || !tabular(rest)) { out.push(src[i]); continue; }
    const q = quote(prefix), last = runEnd(src, i, q), before = src.slice(i, last + 1);
    const v = verse(before, q, refer, i + 1);
    const intro = introduce(out, v.shelf);
    const after = intro ? quoted(v.shelf!.passage, q) : v.out;
    tables.push({ line: i + 1, before, after, why: v.why, shelf: v.shelf?.key, intro });
    out.push(...(after ?? before));
    i = last;
  }
  return { md: out.join("\n"), tables };
}
