import { test, expect } from "vitest";
import { gotoRowActs, type GotoRowDeps } from "./gotoRowActs.ts";
import { journalOf } from "../store/headings.ts";
import type { Screen } from "./screen.svelte.ts";
import type { Here } from "../store/nav.ts";

const books = ["Poems", "Plays"];
const poet = (): Record<string, string> => ({
  "bookshelf/Poet": "# The Poet\n\n" + books.map((b) => "- [" + b + "](#bookshelf/Poet/" + b + ")").join("\n"),
  "bookshelf/Poet/Poems": "# Poems", "bookshelf/Poet/Plays": "# Plays",
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => ["bookshelf/Poet/Poems/" + (i + 1), "# Ode " + (i + 1)])),
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => ["bookshelf/Poet/Plays/" + (i + 1), "# Act of " + (i + 1)])),
});
function rowOn(tag: string, cache = poet(), held: (gt: Screen["goto"]) => () => boolean = () => () => false, here: Here = { kind: "entry", date: "bookshelf", tag }) {
  const gt: Screen["goto"] = { open: false, levels: [], title: null };
  const went: { hash: string; open: boolean }[] = [];
  const session = {
    here,
    save: { flush: () => {} },
    focusText: () => {},
    goto: (hash: string) => { went.push({ hash, open: gt.open }); },
  } as unknown as GotoRowDeps["session"];
  const row = gotoRowActs({ gt, session, layer: { cache }, journal: journalOf(cache), opened: () => {}, focusRow: () => {}, held: held(gt) });
  row.toggle(true);
  return { gt, row, went, cache };
}
const titles = (gt: Screen["goto"]) => gt.title!.list.rows.map((r) => r.title);

test("the row opened on an author of many titles stands its Title box empty under the author; a letter answers, the first match active", () => {
  const { gt, row } = rowOn("Poet");
  expect(gt.title).toEqual({ label: "The Poet", query: "", list: { rows: [], active: -1, count: "", empty: "" } });
  row.title.query("ode 1");
  expect(titles(gt)).toEqual(["Ode 1", "Ode 10", "Ode 11", "Ode 12"]);
  expect(gt.title!.list.active).toBe(0);
});

test("the arrows walk the matches round; Enter closes the row and then goes to the entry; emptying the box drops them", () => {
  const { gt, row, went } = rowOn("Poet");
  row.title.query("ode 1");
  row.title.walk(-1);
  expect(gt.title!.list.active).toBe(3);
  row.title.drop();
  expect(gt.title).toMatchObject({ query: "", list: { rows: [], active: -1 } });
  row.title.query("ode 1");
  row.title.walk(1);
  row.title.enter();
  expect(went).toEqual([{ hash: "#bookshelf/Poet/Poems/10", open: false }]);
  expect(gt.title).toBeNull();
});

test("a title picked closes the row and goes to it", () => {
  const { row, went } = rowOn("Poet");
  row.title.query("ode 1");
  row.title.pick(3);
  expect(went).toEqual([{ hash: "#bookshelf/Poet/Poems/12", open: false }]);
});

test("a book picked in the dropdowns narrows what is typed already; the row closed takes the box away", () => {
  const { gt, row } = rowOn("Poet");
  row.title.query("of");
  expect(gt.title!.list.rows).toHaveLength(12);
  row.pick(1, "Poems");
  expect(gt.title).toMatchObject({ label: "Poems", query: "of", list: { rows: [] } });
  row.toggle(false);
  expect(gt.title).toBeNull();
});

test("a dropdown's last pick closes the row and then goes", () => {
  const { gt, row, went } = rowOn("Poet");
  row.pick(1, "Poems");
  row.pick(2, "3");
  expect(went).toEqual([{ hash: "#bookshelf/Poet/Poems/3", open: false }]);
  expect(gt.open).toBe(false);
});

test("the titles are read again once the store has warmed: what is typed is answered from the whole store", () => {
  const cache = poet();
  delete cache["bookshelf/Poet/Poems/12"];
  const { gt, row } = rowOn("Poet", cache);
  row.title.query("ode 1");
  expect(titles(gt)).toEqual(["Ode 1", "Ode 10", "Ode 11"]);
  cache["bookshelf/Poet/Poems/12"] = "# Ode 12";
  row.reanswer();
  expect(titles(gt)).toEqual(["Ode 1", "Ode 10", "Ode 11", "Ode 12"]);
});

test("a re-read on the warm keeps the match the arrows stood on, or the first when it is gone", () => {
  const cache = poet();
  delete cache["bookshelf/Poet/Poems/12"];
  const { gt, row } = rowOn("Poet", cache);
  row.title.query("ode 1");
  row.title.walk(1);
  row.title.walk(1);
  cache["bookshelf/Poet/Poems/12"] = "# Ode 12";
  row.reanswer();
  expect(titles(gt)[gt.title!.list.active]).toBe("Ode 11");
  delete cache["bookshelf/Poet/Poems/11"];
  row.reanswer();
  expect(gt.title!.list.active).toBe(0);
});

test("a re-read on the warm asks whether the row holds the focus before its levels are drawn again", () => {
  let asked: unknown = null;
  const { gt, row } = rowOn("Poet", poet(), (g) => () => { asked = g.levels; return true; });
  const before = gt.levels;
  row.reanswer();
  expect(asked).toBe(before);
  expect(gt.levels).not.toBe(before);
});

test("on a results page the row opens on what was searched in: a book's author chosen and its next dropdown waiting; under Everything or a shelf nothing chosen", () => {
  const results = (scope: string): Here => ({ kind: "results", page: { q: "ode", scope } });
  const chosen = (gt: Screen["goto"]) => gt.levels.map((l) => l.value);
  expect(chosen(rowOn("Poet", poet(), undefined, results("bookshelf/Poet")).gt)).toEqual(["Poet", null]);
  expect(chosen(rowOn("Poet", poet(), undefined, results("everything")).gt)).toEqual([null]);
  expect(chosen(rowOn("Poet", poet(), undefined, results("bookshelf:Latin")).gt)).toEqual([null]);
});
