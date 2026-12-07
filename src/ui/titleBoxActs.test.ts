import { test, expect } from "vitest";
import { titleBoxActs } from "./titleBoxActs.ts";
import { gotoLevels, gotoPick, type Level } from "./gotoRowModel.ts";
import { journalOf } from "../store/headings.ts";
import type { Screen } from "./screen.svelte.ts";

const books = ["Poems", "Plays"];
const cache: Record<string, string> = {
  "bookshelf/Poet": "# The Poet\n\n" + books.map((b) => "- [" + b + "](#bookshelf/Poet/" + b + ")").join("\n"),
  "bookshelf/Poet/Poems": "# Poems", "bookshelf/Poet/Plays": "# Plays",
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => ["bookshelf/Poet/Poems/" + (i + 1), "# Ode " + (i + 1)])),
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => ["bookshelf/Poet/Plays/" + (i + 1), "# Act of " + (i + 1)])),
};
const w = { keys: Object.keys(cache), cache, journal: journalOf(cache) };
function boxOn(tag: string) {
  const gt: Screen["goto"] = { open: true, levels: gotoLevels(w, "bookshelf", tag), title: null };
  const went: string[] = [];
  const acts = titleBoxActs({ gt, world: () => w, go: (key) => went.push(key) });
  acts.rescope();
  return { gt, acts, went };
}

test("the box stands empty under the author on its page; a letter answers, the first match active", () => {
  const { gt, acts } = boxOn("Poet");
  expect(gt.title).toEqual({ label: "The Poet", query: "", rows: [], active: -1 });
  acts.query("ode 1");
  expect(gt.title!.rows.map((r) => r.title)).toEqual(["Ode 1", "Ode 10", "Ode 11", "Ode 12"]);
  expect(gt.title!.active).toBe(0);
});

test("the arrows walk the matches round; Enter and a pick go to the entry; emptying the box drops them", () => {
  const { gt, acts, went } = boxOn("Poet");
  acts.query("ode 1");
  acts.walk(-1);
  expect(gt.title!.active).toBe(3);
  acts.walk(1);
  acts.walk(1);
  acts.enter();
  expect(went).toEqual(["bookshelf/Poet/Poems/10"]);
  acts.pick(3);
  expect(went[1]).toBe("bookshelf/Poet/Poems/12");
  acts.drop();
  expect(gt.title).toMatchObject({ query: "", rows: [], active: -1 });
});

test("a book picked in the dropdowns narrows what is typed already; the row closed takes the box away", () => {
  const { gt, acts } = boxOn("Poet");
  acts.query("of");
  expect(gt.title!.rows).toHaveLength(12);
  const picked = gotoPick(w, { date: "bookshelf", tag: "Poet" }, gt.levels, { level: 1, value: "Poems" }) as { levels: Level[] };
  gt.levels = picked.levels;
  acts.rescope();
  expect(gt.title).toMatchObject({ label: "Poems", query: "of", rows: [] });
  gt.open = false;
  acts.rescope();
  expect(gt.title).toBeNull();
});

test("the titles are read again once the store has warmed: what is typed is answered from the whole store", () => {
  const partial: Record<string, string> = { ...cache };
  delete partial["bookshelf/Poet/Poems/12"];
  const world = { keys: Object.keys(partial), cache: partial, journal: journalOf(partial) };
  const gt: Screen["goto"] = { open: true, levels: gotoLevels(world, "bookshelf", "Poet"), title: null };
  const acts = titleBoxActs({ gt, world: () => world, go: () => {} });
  acts.rescope();
  acts.query("ode 1");
  expect(gt.title!.rows.map((r) => r.title)).toEqual(["Ode 1", "Ode 10", "Ode 11"]);
  partial["bookshelf/Poet/Poems/12"] = "# Ode 12";
  world.keys = Object.keys(partial);
  acts.reread();
  expect(gt.title!.rows.map((r) => r.title)).toEqual(["Ode 1", "Ode 10", "Ode 11", "Ode 12"]);
});
