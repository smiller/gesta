import { describe, it, expect } from "vitest";
import { searchFold, parseSearchQuery, isWordChar, searchHits, inScope, inBook, searchEntries, linkHits, SEARCH_CAP, type Scope, type IndexRow, type Result } from "./search.ts";

describe("searchFold", () => {
  it("lower-cases, straightens curly apostrophes, stays 1:1 in code units", () => {
    expect(searchFold("Don’t ‘Tis")).toBe("don't 'tis");
    expect(searchFold("İi").length).toBe(2);
    expect(searchFold("İ")).toBe("i");
    expect(searchFold('"quoted"')).toBe('"quoted"');
  });
});
describe("parseSearchQuery", () => {
  it("a footnote mark typed or pasted into the query is skipped, as the text's are", () => {
    expect(parseSearchQuery("Pedenteria ¹ in comparison").needle).toBe("pedenteria in comparison");
    expect(parseSearchQuery("m²").needle).toBe("m²");
  });
  it("substring by default, an edge underscore bounds that end, a doubled one is literal", () => {
    expect(parseSearchQuery("_sister_")).toEqual({ needle: "sister", left: true, right: true });
    expect(parseSearchQuery("sister")).toEqual({ needle: "sister", left: false, right: false });
    expect(parseSearchQuery("__private_")).toEqual({ needle: "_private", left: true, right: true });
    expect(parseSearchQuery("Sister").needle).toBe("sister");
  });
  it("only-underscore and whitespace-exposing queries", () => {
    expect(parseSearchQuery("_")).toEqual({ needle: "_", left: false, right: false });
    expect(parseSearchQuery("__")).toEqual({ needle: "__", left: false, right: false });
    expect(parseSearchQuery("").needle).toBe("");
    expect(parseSearchQuery("   ").needle).toBe("");
    expect(parseSearchQuery("_ hi _")).toEqual({ needle: "hi", left: true, right: true });
  });
});
describe("isWordChar", () => {
  it("letters and digits only", () => {
    expect(isWordChar("a1", 0) && isWordChar("a1", 1)).toBe(true);
    expect(isWordChar("é", 0)).toBe(true);
    expect(isWordChar("'", 0) || isWordChar("’", 0) || isWordChar("_", 0) || isWordChar(" ", 0)).toBe(false);
    expect(isWordChar("a", 5)).toBe(false);
  });
});
describe("searchHits", () => {
  it("boundaries, the stride, and the limit", () => {
    expect(searchHits("aa aa", { needle: "aa", left: true, right: true })).toEqual([0, 3]);
    expect(searchHits("aaa", { needle: "aa", left: true, right: true })).toEqual([]);
    expect(searchHits("banana", { needle: "ana", left: false, right: true })).toEqual([3]);
    expect(searchHits("aaaa", { needle: "aa", left: false, right: false })).toEqual([0, 2]);
    expect(searchHits("_port_ important", { needle: "port", left: true, right: true })).toEqual([1]);
    expect(searchHits("x x x", { needle: "x", left: false, right: false }, 2)).toEqual([0, 2]);
    expect(searchHits("anything", { needle: "", left: false, right: false })).toEqual([]);
  });
});
describe("inScope", () => {
  const ROWS = [
    { date: "2020-06-06", tag: null }, { date: "2020-06-06", tag: "notes" },
    { date: "commonplace", tag: "Journalish" }, { date: "commonplace", tag: "Journalish/Ch" }, { date: "commonplace", tag: "Other/Ch" },
  ];
  it("the ONE filter, every kind against every row shape; an unknown kind fails closed", () => {
    const cases: [Scope, boolean[]][] = [
      [{ kind: "everything" }, [true, true, true, true, true]],
      [{ kind: "journal" }, [true, true, false, false, false]],
      [{ kind: "commonplaces" }, [false, false, true, true, true]],
      [{ kind: "book", ns: "commonplace", book: "Journalish" }, [false, false, true, true, false]],
      [{ kind: "nosuchkind" } as unknown as Scope, [false, false, false, false, false]],
    ];
    for (const [scope, want] of cases) expect(ROWS.map((r) => inScope(r, scope))).toEqual(want);
  });
  it("the journal and the commonplaces together: every day and every commonplace, nothing on the bookshelf", () => {
    const both: Scope = { kind: "journalAndCommonplaces" };
    expect(ROWS.map((r) => inScope(r, both))).toEqual([true, true, true, true, true]);
    expect(inScope({ date: "bookshelf", tag: "Milton, John/PL/1" }, both)).toBe(false);
  });
  it("a book scope carries its namespace, so a same-named commonplace is another book", () => {
    const bookRow = { date: "bookshelf", tag: "Corpus" }, pageRow = { date: "commonplace", tag: "Corpus" };
    expect(inScope(bookRow, { kind: "commonplaces" })).toBe(false);
    expect(inScope(bookRow, { kind: "everything" })).toBe(true);
    expect(inScope(bookRow, { kind: "journal" })).toBe(false);
    expect(inScope(bookRow, { kind: "book", ns: "bookshelf", book: "Corpus" })).toBe(true);
    expect(inScope(pageRow, { kind: "book", ns: "bookshelf", book: "Corpus" })).toBe(false);
    expect(inScope(bookRow, { kind: "book", ns: "commonplace", book: "Corpus" })).toBe(false);
    expect(inBook({ date: "commonplace", tag: "Sean's Books/x" }, "commonplace", "Sean")).toBe(false);
  });
  it("a shelf scope holds its authors' books, every level of each, and nothing else", () => {
    const latin: Scope = { kind: "shelf", ns: "bookshelf", shelf: "Latin", books: new Set(["Horace", "Virgil"]) };
    expect(inScope({ date: "bookshelf", tag: "Horace" }, latin)).toBe(true);
    expect(inScope({ date: "bookshelf", tag: "Virgil/Aeneid/1" }, latin)).toBe(true);
    expect(inScope({ date: "bookshelf", tag: "Milton, John/PL" }, latin)).toBe(false);
    expect(inScope({ date: "commonplace", tag: "Horace" }, latin)).toBe(false);
    expect(inScope({ date: "2020-06-06", tag: null }, latin)).toBe(false);
  });
});
describe("searchEntries", () => {
  const row = (date: string, tag: string | null, text: string): IndexRow => ({ date, tag, text, lower: searchFold(text) });
  const index = [
    row("commonplace", "Books", "The sisters read. Her sister’s book."),
    row("2026-09-07", null, "A Sister of mercy, and resisters."),
    row("2026-09-06", "x", "nothing here"),
  ];
  const text = (r: Result) => r.runs.map((x) => x.text).join("");
  const lands = (r: Result, rows: IndexRow[]) => linkHits(rows.find((x) => x.date === r.date && x.tag === r.tag)!.lower, r.q)[r.nth] === r.at;
  it("one result per occurrence, a passage: its place, its link and its windowed runs marking every hit whole in the window, the scope applied", () => {
    const r = searchEntries(index, "sister", { kind: "everything" });
    expect(r.map((x) => [x.date, x.at, x.q, x.nth])).toEqual([["commonplace", 4, "sister", 0], ["commonplace", 22, "sister", 1], ["2026-09-07", 2, "sister", 0], ["2026-09-07", 25, "sister", 1]]);
    expect(r[0].runs).toEqual([{ text: "The ", mark: false }, { text: "sister", mark: true }, { text: "s read. Her ", mark: false }, { text: "sister", mark: true }, { text: "’s book.", mark: false }]);
    /* "sister’s" folds to "sister's", and an apostrophe is not word glue */
    const whole = searchEntries(index, "_sister_", { kind: "everything" });
    expect(whole.map((x) => [x.date, x.at, x.q, x.nth])).toEqual([["commonplace", 22, "sister", 1], ["2026-09-07", 2, "Sister", 0]]);
    expect(whole[0].runs).toEqual([{ text: "The sisters read. Her ", mark: false }, { text: "sister", mark: true }, { text: "’s book.", mark: false }]);
    expect([...r, ...whole].every((x) => lands(x, index))).toBe(true);
    expect(searchEntries(index, "sister", { kind: "journal" }).map((x) => x.date)).toEqual(["2026-09-07", "2026-09-07"]);
    expect(searchEntries(index, "", { kind: "everything" })).toEqual([]);
  });
  it("the snippet elides on both sides, and the scan collects one past the cap", () => {
    const long = row("commonplace", "L", "x".repeat(40) + " needle " + "y".repeat(40));
    expect(text(searchEntries([long], "needle", { kind: "commonplaces" })[0])).toBe("…" + "x".repeat(29) + " needle " + "y".repeat(29) + "…");
    const many = Array.from({ length: SEARCH_CAP + 50 }, (_, i) => row("2020-01-0" + (i % 9 + 1), String(i), "hit"));
    expect(searchEntries(many, "hit", { kind: "everything" }).length).toBe(SEARCH_CAP + 1);
  });
  it("a link is counted by the rule it is replayed by: words with an edge underscore are counted as text", () => {
    const rows = [row("commonplace", "U", "x _x")];
    expect(searchEntries(rows, "__x", { kind: "everything" }).map((x) => [x.at, x.q, x.nth])).toEqual([[2, "_x", 0]]);
    expect(lands(searchEntries(rows, "__x", { kind: "everything" })[0], rows)).toBe(true);
  });
  it("a link counts every stretch of its words, overlapping ones too, so a hit inside text that repeats itself lands", () => {
    const rows = [row("commonplace", "B", "banana"), row("commonplace", "H", "who had had his back")];
    expect(searchEntries(rows, "ana_", { kind: "everything" }).map((r) => [r.at, r.q, r.nth, lands(r, rows)])).toEqual([[3, "ana", 1, true]]);
    expect(searchEntries(rows, "_had h", { kind: "everything" }).map((r) => [r.at, r.q, r.nth, lands(r, rows)])).toEqual([[4, "had h", 0, true], [8, "had h", 1, true]]);
  });
  it("a query with no markers counts its link the same way, the stretches between its hits included", () => {
    const rows = [row("commonplace", "T", "that that that that")];
    expect(searchEntries(rows, "that that", { kind: "everything" }).map((r) => [r.at, r.nth, lands(r, rows)])).toEqual([[0, 0, true], [10, 2, true]]);
  });
  it("a snippet draws overlapping hits' words once, each mark taking up where the last ended", () => {
    const rows = [row("commonplace", "H", "who had had his back")];
    expect(searchEntries(rows, "_had h", { kind: "everything" }).map((r) => r.runs.map((x) => x.text).join(""))).toEqual(["who had had his back", "who had had his back"]);
  });
});
