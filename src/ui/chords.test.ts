import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { CHORDS, chordAct } from "./chords.ts";

const helpRows = (): [string, string][] => [...readFileSync(new URL("./help.html", import.meta.url), "utf8").matchAll(/<tr><td>(⌃⌘[^<]+)<\/td><td>([^<]+)<\/td><\/tr>/g)].map((m) => [m[1], m[2]]);

describe("the ⌃⌘ chords", () => {
  it("each key is one chord's", () => {
    const keys = CHORDS.map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("help's table lists every chord, in the table's order, in the table's words", () => {
    expect(helpRows()).toEqual(CHORDS.map((c) => [c.label, c.help]));
  });
  it("a key names its chord's act in either case; the reader is refused the writing and panel chords; the editor's own keys name the editor; an unknown key names none", () => {
    expect([chordAct("j", false), chordAct("J", false), chordAct(",", false)]).toEqual(["round", "round", "previous"]);
    expect([chordAct("o", false), chordAct("O", true)]).toEqual(["title", "title"]);
    expect(["h", "b", "s", "n", "e"].map((k) => chordAct(k, true))).toEqual([null, null, null, null, null]);
    expect([chordAct("k", true), chordAct("m", true)]).toEqual(["search", "view"]);
    expect([chordAct("i", false), chordAct("enter", true), chordAct("q", false)]).toEqual(["editor", "editor", null]);
  });
  it("⌃⌘A opens the results as a page; on the results page only the chords that need no entry act, and the editor's keys stay swallowed", () => {
    expect([chordAct("a", false), chordAct("a", true)]).toEqual(["resultsPage", "resultsPage"]);
    const onPage = (k: string) => chordAct(k, false, "results");
    expect(["j", "o", "k", "t", "b", "h", "a"].map(onPage)).toEqual(["round", "title", "search", "today", "bookmarks", "help", "resultsPage"]);
    expect([",", ".", "l", "g", "n", "w", "s", "r", "c", "m", "e"].map(onPage)).toEqual(Array(11).fill(null));
    expect([onPage("i"), onPage("enter")]).toEqual(["editor", "editor"]);
  });
  it("every chord that acts on the entry the editor holds is refused on the results page: the go to toolbar, the reference, the entry link, the word count, the view, replace, line numbering", () => {
    const onEntry = ["gotoToolbar", "reference", "entryLink", "wordCount", "view", "replace", "lines"];
    const refused = CHORDS.filter((c) => onEntry.includes(c.act)).map((c) => [c.act, chordAct(c.key, false, "results")]);
    expect(refused.sort()).toEqual(onEntry.map((a) => [a, null]).sort());
  });
});
