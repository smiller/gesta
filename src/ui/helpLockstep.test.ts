import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import help from "./help.html?raw";
import { opensFence, ROW_KIND_AT, ROW_LABEL_AT, ROW_SKIP_TOKEN, PAGE_AT } from "../model/grammar.ts";
import { conventionsOf } from "../store/conventions.ts";
import { journalOf } from "../store/headings.ts";
const codes = [...help.matchAll(/<code>([^<]+)<\/code>/g)].map((m) => m[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"));
const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
test("every opening line the help shows opens a block, and every block's word is shown", () => {
  const shown = codes.filter((c) => /^::: /.test(c));
  expect(shown.filter((c) => !opensFence(c))).toEqual([]);
  const words = [...read("../model/grammar.ts").matchAll(/_OPEN = \/\^\\s\*:::\\s\*\(?([a-z-]+)/g)].map((m) => m[1].replace(/-$/, ""));
  expect(words.length).toBe(9);
  expect(words.filter((w) => !shown.some((s) => s.startsWith("::: " + w)))).toEqual([]);
});
test("the card colours are the ones drawn", () => {
  const drawn = [...read("../editor/editor.css").matchAll(/^\.page div\.(card-[a-z-]+) \{ background/gm)].map((m) => m[1]).sort();
  expect([...new Set(codes.filter((c) => /^card-[a-z-]+$/.test(c)))].sort()).toEqual(drawn);
});
test("every directive is in the help", () => {
  const page = "# X\n\n::: reference\n" + codes.filter((c) => !c.includes(":::")).join("\n") + "\n:::\n";
  const c = conventionsOf("bookshelf", "A/W/1", journalOf({ "bookshelf/A": page, "bookshelf/A/W": page }));
  expect(Object.entries(c).filter(([, on]) => !on)).toEqual([]);
});
test("every ⟨mark⟩ the help shows is read", () => {
  const marks = codes.filter((c) => c.startsWith("⟨"));
  expect(marks.length).toBe(9);
  expect(marks.filter((m) => !(ROW_KIND_AT.test(m) || ROW_LABEL_AT.test(m) || m === ROW_SKIP_TOKEN || PAGE_AT.test(m)))).toEqual([]);
});
test("a button or an alert quoted in the help says so in the app", () => {
  const app = ["../model/alertText.ts", "./backupsModel.ts", "./menuModel.ts", "./Masthead.svelte", "./Bookmarks.svelte", "./Search.svelte"].map(read).join("\n");
  const quoted = ["not saved", "backups paused — click to resume", "Set up automatic backups…", "Shelves…", "Open as a page", "New author…", "New commonplace…"];
  expect(quoted.filter((q) => !help.includes(q) || !app.includes(q))).toEqual([]);
});
