import { describe, it, expect } from "vitest";
import { listOf } from "./resultsListModel.ts";
import { defaultScope, scopeOptions, resultLabel, sameScope, optionGroups, searchShown, widened, scopeWord, scopeAtWord, pageHref, rowHref, searchList, closeFrom } from "./searchModel.ts";
import { SEARCH_CAP } from "../store/search.ts";
import { searchPageHash } from "../store/nav.ts";
import { entryHash } from "../store/keys.ts";
import { screenState } from "./screen.svelte.ts";
import { journalOf } from "../store/headings.ts";

const cache = {
  "2026-09-07": "day", "commonplace/Books": "# Books", "commonplace/Books/Essay": "# The essay\n\nb", "commonplace/Books/Deep/Down": "d",
  "bookshelf/Milton, John": "# John Milton", "bookshelf/Milton, John/PL/1": "# Book 1",
};
const keys = Object.keys(cache), journal = journalOf(cache);
const r = (date: string, tag: string | null) => ({ date, tag, nth: 0, snippet: "" });

describe("defaultScope", () => {
  it("the open book on any keyed entry, else the journal", () => {
    expect(defaultScope("2026-09-07", "tag")).toEqual({ kind: "journal" });
    expect(defaultScope("commonplace", "Books/Essay")).toEqual({ kind: "book", ns: "commonplace", book: "Books" });
    expect(defaultScope("bookshelf", "Milton, John")).toEqual({ kind: "book", ns: "bookshelf", book: "Milton, John" });
  });
});
describe("widened", () => {
  it("⌃⌘K's next scope: the journal and the commonplaces widen to both, both and every bookshelf scope to Everything, Everything to none", () => {
    const both = { kind: "journalAndCommonplaces" };
    expect(widened({ kind: "journal" })).toEqual(both);
    expect(widened({ kind: "commonplaces" })).toEqual(both);
    expect(widened({ kind: "book", ns: "commonplace", book: "Books" })).toEqual(both);
    expect(widened({ kind: "journalAndCommonplaces" })).toEqual({ kind: "everything" });
    expect(widened({ kind: "book", ns: "bookshelf", book: "Milton, John" })).toEqual({ kind: "everything" });
    expect(widened({ kind: "shelf", ns: "bookshelf", shelf: "Latin", books: new Set(["Horace"]) })).toEqual({ kind: "everything" });
    expect(widened({ kind: "everything" })).toBe(null);
  });
});
describe("scopeOptions", () => {
  it("the four fixed rows, Journal and Commonplaces under Everything, then a labelled group per namespace of its roots by label", () => {
    const o = scopeOptions("2026-09-07", null, { keys: keys, journal: journal });
    expect(o.map((x) => [x.label, x.group])).toEqual([
      ["Everything", null], ["Journal and Commonplaces", null], ["Journal", null], ["Commonplaces", null], ["Books", "Commonplaces"], ["John Milton", "Authors"],
    ]);
    expect(o[1].scope).toEqual({ kind: "journalAndCommonplaces" });
    expect(o[5].scope).toEqual({ kind: "book", ns: "bookshelf", book: "Milton, John" });
  });
  it("the open unregistered book joins its own group, so the preselect has a row", () => {
    const o = scopeOptions("commonplace", "Brand New", { keys: keys, journal: journal });
    expect(o.filter((x) => x.group === "Commonplaces").map((x) => x.label)).toEqual(["Books", "Brand New"]);
    expect(o.some((x) => sameScope(x.scope, defaultScope("commonplace", "Brand New")))).toBe(true);
  });
});
describe("resultLabel", () => {
  it("a day by its date and tag; a page by its label; a sub-entry as book › parent › leaf, the book dropped under its own scope", () => {
    const any = { kind: "everything" } as const;
    expect(resultLabel(r("2026-09-07", null), any, journal)).toBe("2026-09-07");
    expect(resultLabel(r("2026-09-07", "Ideas"), any, journal)).toBe("2026-09-07 · Ideas");
    expect(resultLabel(r("commonplace", "Books"), any, journal)).toBe("Books");
    expect(resultLabel(r("commonplace", "Books/Essay"), any, journal)).toBe("Books › The essay");
    expect(resultLabel(r("commonplace", "Books/Deep/Down"), any, journal)).toBe("Books › Deep › Down");
    expect(resultLabel(r("commonplace", "Books/Deep/Down"), { kind: "book", ns: "commonplace", book: "Books" }, journal)).toBe("Deep › Down");
    expect(resultLabel(r("bookshelf", "Milton, John/PL/1"), any, journal)).toBe("John Milton › PL › Book 1");
    expect(resultLabel(r("commonplace", null), any, journal)).toBe("");
  });
});

describe("scopeOptions on the shelves", () => {
  it("the shelves entry is no book to search within", () => {
    const c = { "bookshelf/Horace": "# Horace", "bookshelf/Shelves": "# Shelves\n\n## Latin\n- [Horace](#bookshelf/Horace)" };
    expect(scopeOptions("2026-09-07", null, { keys: Object.keys(c), journal: journalOf(c) }).map((o) => o.label)).toEqual(["Everything", "Journal and Commonplaces", "Journal", "Commonplaces", "Horace"]);
  });
  it("an author's group is its shelf, in the shelves' order, as in the go-to box", () => {
    const c = { "bookshelf/Horace": "# Horace", "bookshelf/Milton, John": "# John Milton", "bookshelf/Shelves": "# Shelves\n\n## Latin\n- [Horace](#bookshelf/Horace)\n\n## English\n", "commonplace/Notes": "n" };
    expect(scopeOptions("2026-09-07", null, { keys: Object.keys(c), journal: journalOf(c), shelvesMd: c["bookshelf/Shelves"] }).map((o) => [o.group, o.label])).toEqual([
      [null, "Everything"], [null, "Journal and Commonplaces"], [null, "Journal"], [null, "Commonplaces"], ["Commonplaces", "Notes"], ["Latin", "Horace"], ["English", "John Milton"],
    ]);
    expect(scopeOptions("bookshelf", "Shelves", { keys: Object.keys(c), journal: journalOf(c), shelvesMd: c["bookshelf/Shelves"] }).map((o) => [o.group, o.label])).toContainEqual(["Authors", "Shelves"]);
  });
  it("a shelf of more than one author opens with All <shelf>, searching those authors together", () => {
    const c = { "bookshelf/Horace": "# Horace", "bookshelf/Virgil": "# Virgil", "bookshelf/Milton, John": "# John Milton", "bookshelf/Shelves": "# Shelves\n\n## Latin\n- [Virgil](#bookshelf/Virgil)\n- [Horace](#bookshelf/Horace)\n\n## English\n" };
    const o = scopeOptions("2026-09-07", null, { keys: Object.keys(c), journal: journalOf(c), shelvesMd: c["bookshelf/Shelves"] });
    expect(o.map((x) => [x.group, x.label])).toEqual([
      [null, "Everything"], [null, "Journal and Commonplaces"], [null, "Journal"], [null, "Commonplaces"], ["Latin", "All Latin"], ["Latin", "Horace"], ["Latin", "Virgil"], ["English", "John Milton"],
    ]);
    expect(o[4].scope).toEqual({ kind: "shelf", ns: "bookshelf", shelf: "Latin", books: new Set(["Horace", "Virgil"]) });
    expect(sameScope(o[4].scope, { kind: "shelf", ns: "bookshelf", shelf: "Latin", books: new Set() })).toBe(true);
    expect(sameScope(o[4].scope, { kind: "shelf", ns: "bookshelf", shelf: "English", books: new Set(["Horace", "Virgil"]) })).toBe(false);
    expect(sameScope(o[4].scope, o[5].scope)).toBe(false);
  });
});
describe("optionGroups", () => {
  it("the dropdown's runs break where the namespace does as well as the label, keyed by where each starts", () => {
    const c = { "commonplace/Notes": "n", "bookshelf/Horace": "# Horace", "bookshelf/Virgil": "# Virgil", "bookshelf/Shelves": "# Shelves\n\n## Commonplaces\n- [Horace](#bookshelf/Horace)\n- [Virgil](#bookshelf/Virgil)" };
    const o = scopeOptions("2026-09-07", null, { keys: Object.keys(c), journal: journalOf(c), shelvesMd: c["bookshelf/Shelves"] });
    expect(optionGroups(o).map((g) => [g.group, g.at.map((i) => o[i].label)])).toEqual([
      [null, ["Everything", "Journal and Commonplaces", "Journal", "Commonplaces"]], ["Commonplaces", ["Notes"]], ["Commonplaces", ["All Commonplaces", "Horace", "Virgil"]],
    ]);
  });
});

describe("searchShown", () => {
  it("what the row shows: open, whether as the page, the query its rows answer, and its results list as every results list is published", () => {
    const sr = screenState(5).search;
    expect(searchShown(sr)).toEqual({ open: false, page: false, answered: null, close: "unasked", rows: 0, active: -1, count: "", empty: "" });
    Object.assign(sr, { open: true, page: true, query: "outside ", answered: "outside", list: listOf([{ result: r("commonplace", "Links"), where: "Links", runs: [], q: "sister", close: false }]) });
    expect(searchShown(sr)).toEqual({ open: true, page: true, answered: "outside", close: "unasked", rows: 1, active: 0, count: "1 match", empty: "" });
  });
});
describe("the results page's scope", () => {
  it("a scope is named in the page's address by a word, a book by its key and a shelf by its name, and read back to its option; one gone reads as Everything", () => {
    const c = { "bookshelf/Horace": "# Horace", "bookshelf/Virgil": "# Virgil", "bookshelf/Milton, John": "# John Milton", "commonplace/Notes": "n", "bookshelf/Shelves": "# Shelves\n\n## Latin\n- [Virgil](#bookshelf/Virgil)\n- [Horace](#bookshelf/Horace)\n\n## English\n" };
    const o = scopeOptions("2026-09-07", null, { keys: Object.keys(c), journal: journalOf(c), shelvesMd: c["bookshelf/Shelves"] });
    expect(o.map((x) => scopeWord(x.scope))).toEqual(["everything", "journal-and-commonplaces", "journal", "commonplaces", "commonplace/Notes", "bookshelf:Latin", "bookshelf/Horace", "bookshelf/Virgil", "bookshelf/Milton, John"]);
    for (let i = 0; i < o.length; i++) expect(scopeAtWord(o, scopeWord(o[i].scope))).toBe(i);
    expect(scopeAtWord(o, "bookshelf/Catullus")).toBe(0);
    expect(scopeAtWord(o, "")).toBe(0);
  });
});
describe("the results page's links", () => {
  it("the page's own link carries the query as typed, trimmed, and the scope picked; a row's link is its passage, as the jump lands on it", () => {
    const sr = screenState(5).search;
    sr.options = scopeOptions("bookshelf", "Milton, John/PL/1", { keys, journal });
    sr.scopeAt = sr.options.findIndex((o) => o.label === "John Milton");
    sr.query = "  sons of Belial ";
    expect(pageHref(sr)).toBe(searchPageHash("sons of Belial", "bookshelf/Milton, John"));
    sr.options = [];
    expect(pageHref(sr)).toBe(searchPageHash("sons of Belial", "everything"));
    expect(rowHref({ date: "bookshelf", tag: "Milton, John/PL/1", at: 0, q: "Belial", nth: 2, runs: [] })).toBe(entryHash("bookshelf", "Milton, John/PL/1", { q: "Belial", nth: 2 }));
  });
});
describe("the results with close matches", () => {
  const sr = (tag: string, close = false) => ({ result: { date: "commonplace", tag, at: 0, q: "x", nth: 0, runs: [] }, where: tag, close });
  it("unasked, as ever; asked, the exact rows then the close, the count naming both, the active row kept as the close ones come", () => {
    expect(searchList([sr("A")], [], "unasked")).toEqual(listOf([sr("A")], { empty: "No matches.", cap: SEARCH_CAP }));
    const pending = searchList([sr("A"), sr("B")], [], "pending");
    expect([pending.count, pending.rows.length, pending.empty]).toEqual(["2 exact matches · close matches still to come", 2, ""]);
    const answered = searchList([sr("A"), sr("B")], [sr("C", true)], "answered", 1);
    expect([answered.count, answered.rows.map((r) => r.where), answered.active, closeFrom(answered)]).toEqual(["2 exact matches · 1 close match", ["A", "B", "C"], 1, 2]);
    expect(searchList([], [sr("C", true), sr("D", true)], "answered").count).toBe("No exact matches · 2 close matches");
    expect(searchList([sr("A")], [], "answered").count).toBe("1 exact match · no close matches");
    const none = searchList([], [], "answered");
    expect([none.count, none.rows.length, none.active, closeFrom(none)]).toEqual(["No exact matches · no close matches", 0, -1, -1]);
    const many = Array.from({ length: SEARCH_CAP + 1 }, (_, i) => sr("P" + i));
    expect(searchList(many, [], "pending").count).toBe("Showing the first 10,000 exact matches — narrow your search · close matches still to come");
  });
});
