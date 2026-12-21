import { describe, it, expect } from "vitest";
import { linksTo } from "./entryLinks.ts";
import { movePlan, placeIn, type MovePlan } from "./move.ts";

const HERE = "file:///g/index.html";
const at = (key: string) => linksTo(key, HERE + "#2026-09-01");
const toZ = (key: string): string => key.replace("commonplace/A/B", "commonplace/A/Z");

describe("a link to an entry, in every form, by every act", () => {
  const B = at("commonplace/A/B");
  const NEW = "#commonplace/A/Z";
  const FORMS: [string, string, string | null, string | null][] = [
    ["an address", "see [x](#commonplace/A/B) here", "see [x](" + NEW + ") here", "see  here"],
    ["one to a line", "see [x](#commonplace/A/B?line=3) here", "see [x](" + NEW + "?line=3) here", "see  here"],
    ["one to a highlight", "see [x](#commonplace/A/B?h=the%20walls&n=2) here", "see [x](" + NEW + "?h=the%20walls&n=2) here", "see  here"],
    ["one to an entry under it", "see [x](#commonplace/A/B/c) here", "see [x](" + NEW + "/c) here", "see  here"],
    ["an encoded slash", "see [x](#commonplace/A%2FB) here", "see [x](" + NEW + ") here", "see  here"],
    ["a letter in hex", "see [x](#commonplace/A/%42) here", "see [x](" + NEW + ") here", "see  here"],
    ["angle brackets", "see [x](<#commonplace/A/B>) here", "see [x](" + NEW + ") here", "see  here"],
    ["a full URL to this copy of the app", "see [x](" + HERE + "?fresh#commonplace/A/B) here", "see [x](" + NEW + ") here", "see  here"],
    ["around a picture", "see [![](a.webp)](#commonplace/A/B) here", "see [![](a.webp)](" + NEW + ") here", "see ![](a.webp) here"],
    ["around a picture and its caption", "[![](a.webp) cap](#commonplace/A/B)", "[![](a.webp) cap](" + NEW + ")", "![](a.webp)"],
    ["over a line break", "see [one\ntwo](#commonplace/A/B) here", "see [one\ntwo](" + NEW + ") here", "see  here"],
    ["around a page label", "see [x ⟨138⟩ y](#commonplace/A/B) here", "see [x ⟨138⟩ y](" + NEW + ") here", "see ⟨138⟩ here"],
    ["a full URL to another copy", "[x](file:///other/index.html#commonplace/A/B)", null, null],
    ["another site", "[x](https://example.com/p.html#commonplace/A/B)", null, null],
    ["a longer name", "[x](#commonplace/A/Bee)", null, null],
    ["the name in other capitals", "[x](#commonplace/A/b)", null, null],
    ["the name going on after an apostrophe", "[x](#commonplace/A/B's%20end)", null, null],
    ["the entry above it", "[x](#commonplace/A)", null, null],
    ["another namespace", "[x](#bookshelf/A/B)", null, null],
    ["an address in code", "`#commonplace/A/B`", null, null],
    ["an address in plain text", "at #commonplace/A/B it stands", null, null],
  ];
  it.each(FORMS)("%s: found, moved and removed alike, or left by all three", (_, md, moved, removed) => {
    expect(B.in(md)).toBe(moved !== null);
    expect(B.entries({ "commonplace/Q": md }, [])).toEqual(moved === null ? [] : ["commonplace/Q"]);
    expect(B.moved(md, toZ)).toBe(moved);
    expect(B.removed(md)).toBe(removed);
    if (moved !== null) expect(B.in(moved)).toBe(false);
  });
  it("a text that does not parse is found by the addresses it holds, and is never changed", () => {
    const broken = "::: grid\n[x](#commonplace/A/B)\n:::";
    expect(B.in(broken)).toBe(true);
    expect(B.entries({ "commonplace/Q": broken }, [])).toEqual(["commonplace/Q"]);
    expect(B.moved(broken, toZ)).toBeNull();
    expect(B.removed(broken)).toBeNull();
    expect(B.in("::: grid\n[x](#commonplace/A/Bee)\n:::")).toBe(false);
  });
  it("the entries come in order, those excepted left out", () => {
    const l = "[x](#commonplace/A/B)";
    expect(B.entries({ "commonplace/R": l, "commonplace/A/B": l, "2026-09-14": l, "commonplace/S": "none" }, ["commonplace/A/B"])).toEqual(["2026-09-14", "commonplace/R"]);
  });
});

describe("names an address can spell many ways", () => {
  const FINDS: [string, string][] = [
    ["bookshelf/C. P. Cavafy", "[a](#bookshelf/C.%20P.%20Cavafy%2fWalls)"],
    ["bookshelf/C. P. Cavafy", "[a](<#bookshelf/C. P. Cavafy/Candles>)"],
    ["bookshelf/Cavafy, C. P", "[w](#bookshelf/Cavafy%2c%20C.%20P)"],
    ["bookshelf/O'Brien, Flann", "[x](#bookshelf/O'Brien%2C%20Flann) and more"],
    ["commonplace/Notes(2)", "see [x](#commonplace/Notes(2)) here"],
    ["commonplace/Notes(2)", "see [x](#commonplace/Notes%282%29/a) here"],
    ["2026-09-05/Mum's visit", "[x](#2026-09-05/Mum's%20visit)"],
  ];
  it.each(FINDS)("%s is found in %s", (key, md) => {
    expect(at(key).entries({ "commonplace/Q": md }, [])).toEqual(["commonplace/Q"]);
  });
  it("a name is not found in one that goes on in brackets, or in a day's that goes on after an apostrophe", () => {
    expect(at("commonplace/Notes").in("see [x](#commonplace/Notes(2)) here")).toBe(false);
    expect(at("2026-09-05/Mum").in("[x](#2026-09-05/Mum's%20visit)")).toBe(false);
  });
});

describe("links moved by a plan", () => {
  const TO = "bookshelf/Miller, Sean/Essays";
  const CACHE = { "commonplace/Essays": "e", "commonplace/Essays/birds": "# Birds\n", "commonplace/Essays/old": "# Growing\n", "bookshelf/Miller, Sean": "m", [TO]: "t", [TO + "/new"]: "# Growing\n" };
  const plan = movePlan(CACHE, "commonplace/Essays", TO) as MovePlan;
  it("a link into the entry goes where the plan puts it, a twin's to the one there", () => {
    const l = at("commonplace/Essays"), place = placeIn(plan, "commonplace/Essays");
    expect(l.moved("[a](#commonplace/Essays/birds?line=3) [b](#commonplace/Essays/old) [c](#commonplace/Essays/not%20there)", place))
      .toBe("[a](#bookshelf/Miller%2C%20Sean/Essays/birds?line=3) [b](#bookshelf/Miller%2C%20Sean/Essays/new) [c](#bookshelf/Miller%2C%20Sean/Essays/not%20there)");
  });
  it("a link labelled with the entry's old name takes the new; another label, or a link to a sub-entry, is left", () => {
    expect(at("commonplace/A/B").moved("[B](#commonplace/A/B) [mine](#commonplace/A/B) [B](#commonplace/A/B/c)", toZ, { was: "B", now: "Z" }))
      .toBe("[Z](#commonplace/A/Z) [mine](#commonplace/A/Z) [B](#commonplace/A/Z/c)");
  });
});

describe("links labelled by the entry's heading", () => {
  const one = at("commonplace/Book/1");
  it("a minted label takes the new heading, a hand-written one stays, and the bare name returns when the heading goes", () => {
    expect(one.headed("[1](#commonplace/Book/1) and [read this](#commonplace/Book/1)", { was: "", now: "The Essay" })).toBe("[The Essay](#commonplace/Book/1) and [read this](#commonplace/Book/1)");
    expect(one.headed("[The Essay](#commonplace/Book/1)", { was: "The Essay", now: "A New Title" })).toBe("[A New Title](#commonplace/Book/1)");
    expect(one.headed("[A New Title](#commonplace/Book/1)", { was: "A New Title", now: "" })).toBe("[1](#commonplace/Book/1)");
    expect(one.headed("[1](#commonplace/Book/1)", { was: "same", now: "same" })).toBeNull();
    expect(one.headed("[Title: a] b](#commonplace/Book/1)", { was: "", now: "Title: a] b" })).toBeNull();
  });
  it("whatever the address's spelling; a link to a line, or to an entry under it, keeps its label", () => {
    expect(one.headed("[1](#commonplace/Book%2F1)", { was: "", now: "The Essay" })).toBe("[The Essay](#commonplace/Book%2F1)");
    expect(one.headed("[1](#commonplace/Book/1?line=3) [1](#commonplace/Book/1/1)", { was: "", now: "The Essay" })).toBeNull();
  });
});
