import { describe, it, expect } from "vitest";
import { linkRuns, rewriteLinks, dropLinks, relabelLinks } from "./links.ts";
import { parseMarkdown } from "../model/parse.ts";

describe("linkRuns", () => {
  it("one run per link, adjacent marks merged, text across emphasis kept", () => {
    const runs = linkRuns(parseMarkdown("See [the *essay*](#commonplace/B/E) and [x](https://x.org/).\n\n[again](#commonplace/B/E)"));
    expect(runs.map((r) => [r.href, r.text])).toEqual([["#commonplace/B/E", "the essay"], ["https://x.org/", "x"], ["#commonplace/B/E", "again"]]);
  });
});
describe("dropLinks", () => {
  const ideas = (href: string): boolean => href === "#2026-09-07/Ideas";
  it("drops the links of a deleted entry, and an emptied paragraph with them; null when nothing pointed there", () => {
    expect(dropLinks("Before.\n\n[Ideas](#2026-09-07/Ideas)\n\nAfter [Ideas](#2026-09-07/Ideas) here, [other](#2026-09-07/Other).", ideas)).toBe("Before.\n\nAfter  here, [other](#2026-09-07/Other).");
    expect(dropLinks("[x](#2026-09-07/Other)", ideas)).toBeNull();
  });
  it("a list item emptied goes with its link, and a list emptied of its last; one with more in it stays", () => {
    const link = "[Ideas](#2026-09-07/Ideas)";
    expect(dropLinks("- a\n- " + link + "\n- c", ideas)).toBe("- a\n- c");
    expect(dropLinks("Before.\n\n- " + link + "\n\nAfter.", ideas)).toBe("Before.\n\nAfter.");
    expect(dropLinks("- a\n  - " + link + "\n- c", ideas)).toBe("- a\n- c");
    expect(dropLinks("- see " + link + "\n- c", ideas)).toBe("- see \n- c");
    expect(dropLinks("- " + link + "\n  - under it", ideas)).toContain("under it");
    expect(dropLinks("- " + link, ideas)).toBe("");
  });
  it("a picture stays when the link around it goes, or one beside it, the link's own words going", () => {
    expect(dropLinks("[![](a.webp)](#2026-09-07/Ideas)", ideas)).toBe("![](a.webp)");
    expect(dropLinks("[![](a.webp) Ideas](#2026-09-07/Ideas)", ideas)).toBe("![](a.webp)");
    expect(dropLinks("![](a.webp)[Ideas](#2026-09-07/Ideas)", ideas)).toBe("![](a.webp)");
    expect(dropLinks("[![](a.webp)](#2026-09-07/Other)", ideas)).toBeNull();
  });
});
describe("relabelLinks", () => {
  it("relabels a minted label to the new heading, leaves a hand-written one, returns to the bare name when the heading goes", () => {
    const href = "#commonplace/Book/1";
    expect(relabelLinks("[1](#commonplace/Book/1) and [read this](#commonplace/Book/1)", href, "1", { was: "", now: "The Essay" })).toBe("[The Essay](#commonplace/Book/1) and [read this](#commonplace/Book/1)");
    expect(relabelLinks("[The Essay](#commonplace/Book/1)", href, "1", { was: "The Essay", now: "A New Title" })).toBe("[A New Title](#commonplace/Book/1)");
    expect(relabelLinks("[A New Title](#commonplace/Book/1)", href, "1", { was: "A New Title", now: "" })).toBe("[1](#commonplace/Book/1)");
    expect(relabelLinks("[1](#commonplace/Book/1)", href, "1", { was: "same", now: "same" })).toBeNull();
    expect(relabelLinks("[Title: a] b](#commonplace/Book/1)", href, "1", { was: "", now: "Title: a] b" })).toBeNull();
  });
});
describe("rewriteLinks", () => {
  it("keeps the marks inside a hand-written label when only the href moves", () => {
    expect(rewriteLinks("See [the *Ideas* page](#a) and [**bold** and *it*](#a).", () => ({ href: "#b" }))).toBe("See [the *Ideas* page](#b) and [**bold** and *it*](#b).");
  });
  it("returns null for an unparseable text, and keeps the surrounding markdown byte for byte", () => {
    expect(rewriteLinks("::: verse 1x\nno\n:::", () => ({ href: "#x" }))).toBeNull();
    const md = "# Title\n\n> quoted [a](#a) text\n\n::: verse\nline | [b](#b)\n:::\n";
    expect(rewriteLinks(md, (r) => ({ href: r.href + "2" }))).toBe("# Title\n\n> quoted [a](#a2) text\n\n::: verse\nline | [b](#b2)\n:::");
  });
});
