import { describe, it, expect } from "vitest";
import { linkRuns, rewriteLinks } from "./links.ts";
import { parseMarkdown } from "../model/parse.ts";

describe("linkRuns", () => {
  it("one run per link, adjacent marks merged, text across emphasis kept", () => {
    const runs = linkRuns(parseMarkdown("See [the *essay*](#commonplace/B/E) and [x](https://x.org/).\n\n[again](#commonplace/B/E)"));
    expect(runs.map((r) => [r.href, r.text])).toEqual([["#commonplace/B/E", "the essay"], ["https://x.org/", "x"], ["#commonplace/B/E", "again"]]);
  });
  it("a picture's link is a run apart from the words beside it, with none of its own, and kept", () => {
    const runs = linkRuns(parseMarkdown("[one ![](a.webp) two](#a)"));
    expect(runs.map((r) => [r.href, r.text, !!r.kept])).toEqual([["#a", "one ", false], ["#a", "", true], ["#a", " two", false]]);
  });
});
describe("links removed", () => {
  const dropLinks = (md: string, gone: (href: string) => boolean): string | null => rewriteLinks(md, (run) => (gone(run.href) ? { remove: true } : null));
  const ideas = (href: string): boolean => href === "#2026-09-07/Ideas";
  it("drops links, and an emptied paragraph with them; null when there is none to drop", () => {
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
  it("a paragraph or list item left with nothing but line breaks goes too", () => {
    const link = "[Ideas](#2026-09-07/Ideas)";
    expect(dropLinks("- " + link + "\n  " + link + "\n- x", ideas)).toBe("- x");
    expect(dropLinks("Before.\n\n[one\ntwo](#2026-09-07/Ideas)\n\nAfter.", ideas)).toBe("Before.\n\nAfter.");
    expect(dropLinks(link + "\nstays", ideas)).toContain("stays");
  });
  it("a picture stays when the link around it goes, or one beside it, the link's own words going", () => {
    expect(dropLinks("[![](a.webp)](#2026-09-07/Ideas)", ideas)).toBe("![](a.webp)");
    expect(dropLinks("[![](a.webp) Ideas](#2026-09-07/Ideas)", ideas)).toBe("![](a.webp)");
    expect(dropLinks("![](a.webp)[Ideas](#2026-09-07/Ideas)", ideas)).toBe("![](a.webp)");
    expect(dropLinks("[![](a.webp)](#2026-09-07/Other)", ideas)).toBeNull();
  });
});
describe("rewriteLinks", () => {
  it("keeps the marks inside a hand-written label when only the href moves", () => {
    expect(rewriteLinks("See [the *Ideas* page](#a) and [**bold** and *it*](#a).", () => ({ href: "#b" }))).toBe("See [the *Ideas* page](#b) and [**bold** and *it*](#b).");
  });
  it("returns null for an unparseable text, and keeps the surrounding markdown byte for byte", () => {
    expect(rewriteLinks("::: grid\n[no](#a)\n:::", () => ({ href: "#x" }))).toBeNull();
    const md = "# Title\n\n> quoted [a](#a) text\n\n::: verse\nline | [b](#b)\n:::\n";
    expect(rewriteLinks(md, (r) => ({ href: r.href + "2" }))).toBe("# Title\n\n> quoted [a](#a2) text\n\n::: verse\nline | [b](#b2)\n:::");
  });
});
