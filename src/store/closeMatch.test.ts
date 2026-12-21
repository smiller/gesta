import { describe, it, expect } from "vitest";
import { closeMatches } from "./closeMatch.ts";
import { closeResults } from "./closeResults.ts";
import { sameWord, wordOf, queryWords } from "./closeWords.ts";
import { nearIndex } from "./nearIndex.ts";
import { searchFold, SCOPE_EVERYTHING, SCOPE_JOURNAL, type IndexRow } from "./search.ts";

const row = (key: string, text: string): IndexRow => {
  const cut = key.indexOf("/");
  return { date: cut < 0 ? key : key.slice(0, cut), tag: cut < 0 ? null : key.slice(cut + 1), text, lower: searchFold(text) };
};
const BROWNE = "I love him so much that I should be content to want him; and if I have not loved him at all: when I am from him, I am dead till I be with him; when I am with him, I am not satisfied, but would still be nearer him. United souls are not satisfied with imbraces, but desire to be truly each other.";
const PORTIA = "Then must the Jew be merciful. On what compulsion must I? Tell me that. The quality of mercy is not strain’d, It droppeth as the gentle rain from heaven";
const SILK = "I have therefore enlarged that common Memento mori into a more Christian memorandum, those strange and mystical transmigrations that I have observed in silk-worms turned my philosophy into divinity.";
/* pages enough that a word on one of them is rare */
const filler = Array.from({ length: 40 }, (_, i) => row("bookshelf/Filler/" + i, "The page " + i + " of a book where nothing of note is said by anyone at all."));
const shelf = (...pages: IndexRow[]): IndexRow[] => [...pages, ...filler];
function built(rows: IndexRow[]) {
  const near = nearIndex();
  while (!near.step(rows, Infinity));
  return near;
}
const found = (rows: IndexRow[], query: string, near = built(rows)) =>
  closeMatches(near.pages(rows), query).map((m) => ({ key: rows[m.page] ? rows[m.page].tag : null, passage: rows[m.page].text.slice(m.at, m.end), cover: m.cover }));

describe("a word in a close match", () => {
  it("is the same by case, by old spelling, by one letter in a word of five or more, an inner apostrophe joining it", () => {
    const same = (a: string, b: string) => sameWord(wordOf(searchFold(a)), wordOf(searchFold(b)));
    expect([same("Embraces", "imbraces"), same("strained", "strain’d"), same("opticks", "optics"), same("love", "loue"), same("joy", "ioy"), same("felicity", "felicitie")]).toEqual([true, true, true, true, true, true]);
    expect([same("cat", "cot"), same("happiness", "happenings"), same("him", "his")]).toEqual([false, false, false]);
    expect(queryWords("Not strain’d, it droppeth").map((w) => w.w)).toEqual(["not", "straind", "it", "droppeth"]);
  });
});

describe("close matches", () => {
  it("a quotation with other punctuation, a spelling and a clause left out finds its passage, from its first matched word to its last", () => {
    const rows = shelf(row("bookshelf/Browne/2.6", BROWNE));
    const [m] = found(rows, "When I am from him, I am dead till I be with him. United souls are not satisfied with embraces");
    expect(m.key).toBe("Browne/2.6");
    expect(m.passage).toBe("when I am from him, I am dead till I be with him; when I am with him, I am not satisfied, but would still be nearer him. United souls are not satisfied with imbraces");
    expect(m.cover).toBe(1);
  });
  it("a word kept together by an apostrophe, and a rare word near the rest though words between were left out", () => {
    const rows = shelf(row("bookshelf/Shakespeare/4.1", PORTIA), row("bookshelf/Browne/1.39", SILK));
    expect(found(rows, "quality of mercy is not strained").map((m) => m.passage)).toEqual(["quality of mercy is not strain’d"]);
    const [silk] = found(rows, "strange and mystical transmigrations of silkworms");
    expect([silk.passage, silk.cover]).toEqual(["strange and mystical transmigrations that I have observed in silk-worms", 5 / 6]);
  });
  it("too little of the query, a query of fewer than three words, or one of common words alone finds nothing", () => {
    const rows = shelf(row("bookshelf/Browne/2.6", BROWNE));
    expect(found(rows, "United souls are never content with their lot in this world")).toEqual([]);
    expect(found(rows, "United souls")).toEqual([]);
    expect(found(rows, "the page of a book")).toEqual([]);
  });
  it("a page written since the index was built is read as it now stands, and one deleted is not read", () => {
    const rows = shelf(row("bookshelf/Browne/2.6", "Nothing yet."), row("bookshelf/Shakespeare/4.1", PORTIA));
    const near = built(rows);
    const now = [row("bookshelf/Browne/2.6", BROWNE), ...rows.slice(2), row("bookshelf/Browne/2.7", SILK)];
    expect(found(now, "United souls are not satisfied with embraces", near).map((m) => m.key)).toEqual(["Browne/2.6"]);
    expect(found(now, "quality of mercy is not strained", near)).toEqual([]);
    expect(found(now, "strange and mystical transmigrations of silkworms", near).map((m) => m.key)).toEqual(["Browne/2.7"]);
  });
});

describe("close results", () => {
  it("each a passage of its page linked by its own words and their place among them, a snippet around it with the matched words marked; none where an exact match stands, none outside the scope", () => {
    const twice = "Ere this the dead till I be with him. " + BROWNE;
    const rows = shelf(row("bookshelf/Browne/2.6", twice), row("2026-12-21", "As Browne says, when I am from him, I am dead till I be with him. United souls are not satisfied with embraces."));
    const near = built(rows).pages(rows);
    const q = "When I am from him, I am dead till I be with him. United souls are not satisfied with embraces";
    const got = closeResults(near, q, SCOPE_EVERYTHING);
    expect(got.map((r) => [r.date, r.tag])).toEqual([["bookshelf", "Browne/2.6"]]);
    const [r] = got;
    expect(r.q).toBe("when I am from him, I am dead till I be with him; when I am with him, I am not satisfied, but would still be nearer him. United souls are not satisfied with imbraces");
    expect(r.nth).toBe(0);
    expect(r.runs.filter((x) => x.mark).map((x) => x.text).join(" ")).toBe("when I am from him I am dead till I be with him him United souls are not satisfied with imbraces");
    const at = twice.indexOf(r.q);
    expect(r.runs.map((x) => x.text).join("")).toBe("…" + twice.slice(at - 30, at + r.q.length + 30) + "…");
    expect(closeResults(near, q, SCOPE_JOURNAL)).toEqual([]);
  });
  it("a passage repeated on its page is linked to the right one of them", () => {
    const rows = shelf(row("bookshelf/Shakespeare/4.1", PORTIA + " And again: the quality of mercy is not strain’d."));
    const got = closeResults(built(rows).pages(rows), "quality of mercy is not strained", SCOPE_EVERYTHING);
    expect(got.map((r) => [r.q, r.nth])).toEqual([["quality of mercy is not strain’d", 0], ["quality of mercy is not strain’d", 1]]);
  });
});
