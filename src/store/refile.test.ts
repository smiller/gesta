import { describe, it, expect } from "vitest";
import { pointsInto, mayName, withHeading, linkingKeys, linkedFrom } from "./refile.ts";

describe("pointsInto", () => {
  const into = pointsInto("bookshelf", "C. P. Cavafy");
  it("finds an address into the old name in any spelling, and not a longer name's", () => {
    expect(into("[x](#bookshelf/C.%20P.%20Cavafy/Walls)")).toBe(true);
    expect(into("[x](#bookshelf/C.%20P.%20Cavafy)")).toBe(true);
    expect(into("[x](#bookshelf/C.%20P.%20Cavafy%20Jr)")).toBe(false);
    expect(into("C. P. Cavafy wrote it")).toBe(false);
  });
  it("reads a link by the key it names, whatever its escapes: an encoded slash, lowercase hex, an angle-bracketed destination", () => {
    expect(into("[w](#bookshelf/C.%20P.%20Cavafy%2FWalls)")).toBe(true);
    expect(into("[w](#bookshelf/C.%20P.%20Cav%61fy)")).toBe(true);
    expect(into("[w](<#bookshelf/C. P. Cavafy>)")).toBe(true);
    expect(pointsInto("bookshelf", "Cavafy, C. P")("[w](#bookshelf/Cavafy%2c%20C.%20P)")).toBe(true);
  });
  it("a link by its full URL, or around a picture, is one; an address in code or plain text is not", () => {
    expect(into("[x](file:///g/index.html#bookshelf/C.%20P.%20Cavafy/Walls)")).toBe(true);
    expect(into("[![](a.webp)](#bookshelf/C.%20P.%20Cavafy)")).toBe(true);
    expect(into("`#bookshelf/C.%20P.%20Cavafy`")).toBe(false);
    expect(into("at #bookshelf/C.%20P.%20Cavafy it stands")).toBe(false);
  });
  it("a text that does not parse is judged by the addresses it holds", () => {
    expect(into("::: verse 1x\n[x](#bookshelf/C.%20P.%20Cavafy)\n:::")).toBe(true);
    expect(into("::: verse 1x\n[x](#bookshelf/Horace)\n:::")).toBe(false);
  });
  it("a name differing only in its capitals, or going on after an apostrophe, is another name", () => {
    expect(pointsInto("2026-09-05", "draft")("[Draft](#2026-09-05/Draft)")).toBe(false);
    expect(pointsInto("2026-09-05", "Mum")("[x](#2026-09-05/Mum's%20visit)")).toBe(false);
    expect(pointsInto("2026-09-05", "Mum's visit")("[x](#2026-09-05/Mum's%20visit)")).toBe(true);
  });
});

describe("mayName", () => {
  const may = mayName("bookshelf", "C. P. Cavafy");
  it("an address under the name in any spelling: encoded, an encoded slash, lowercase hex, a letter in hex, in angle brackets, in a full URL, with a payload, or a link's definition", () => {
    for (const md of [
      "[a](#bookshelf/C.%20P.%20Cavafy)", "[a](#bookshelf/C.%20P.%20Cavafy%2FWalls)",
      "[a](#bookshelf/C.%20P.%20Cav%61fy)", "[a](<#bookshelf/C. P. Cavafy/Candles>)", "[a](file:///g/index.html#bookshelf/C.%20P.%20Cavafy)",
      "[a](#bookshelf/C.%20P.%20Cavafy/Walls?line=3)", "[a][r]\n\n[r]: #bookshelf/C.%20P.%20Cavafy/Walls", "[a](#bookshelf/C.%20P.%20Cavafy%2fWalls)",
    ]) expect(may(md)).toBe(true);
  });
  it("a name with a straight apostrophe or brackets is read whole, the link's closing bracket not taken for its end", () => {
    expect(mayName("bookshelf", "O'Brien, Flann")("[x](#bookshelf/O'Brien%2C%20Flann) and more")).toBe(true);
    expect(mayName("commonplace", "Notes(2)")("see [x](#commonplace/Notes(2)) here")).toBe(true);
    expect(mayName("commonplace", "Notes(2)")("see [x](#commonplace/Notes%282%29/a) here")).toBe(true);
    expect(mayName("commonplace", "Notes")("see [x](#commonplace/Notes(2)) here")).toBe(false);
  });
  it("another author, a longer name, another namespace and no address are not", () => {
    for (const md of ["[a](#bookshelf/Carroll%2C%20Lewis)", "[a](#bookshelf/C.%20P.%20Cavafy%20Jr)", "[a](#commonplace/C.%20P.%20Cavafy)", "C. P. Cavafy wrote it"]) expect(may(md)).toBe(false);
  });
});

describe("withHeading", () => {
  it("a page with no level-one heading gets one, first; a headed page is left", () => {
    expect(withHeading("", "Sean Miller")).toBe("# Sean Miller\n");
    expect(withHeading("- [Book](#bookshelf/Sean%20Miller/Book)\n", "Sean Miller")).toBe("# Sean Miller\n\n- [Book](#bookshelf/Sean%20Miller/Book)\n");
    expect(withHeading("## Works\n", "Sean Miller")).toBe("# Sean Miller\n\n## Works\n");
    expect(withHeading("# C. P. Cavafy\n", "C. P. Cavafy")).toBeNull();
  });
});

describe("linkingKeys", () => {
  it("the entries outside the moved set and its copies holding an address under the name moved", () => {
    const cache = { "2026-09-14": "a [x](#bookshelf/C.%20P.%20Cavafy)", "2026-09-15": "plain bookshelf/ talk", "commonplace/Links": "[y](#bookshelf/Horace)", "bookshelf/C. P. Cavafy": "[z](#bookshelf/C.%20P.%20Cavafy/Walls)", "bookshelf/Cavafy, C. P": "[z](#bookshelf/C.%20P.%20Cavafy/Walls)" };
    expect(linkingKeys(cache, "bookshelf", "C. P. Cavafy", { "bookshelf/C. P. Cavafy": "bookshelf/Cavafy, C. P" })).toEqual(["2026-09-14"]);
  });
});

describe("linkedFrom", () => {
  it("the entries, but those going, that link under the name, by a full URL or around a picture included", () => {
    const cache = {
      "commonplace/A/B": "[own](#commonplace/A/B)", "commonplace/Plain": "[x](#commonplace/A/B)", "commonplace/Full": "[x](file:///a/index.html#commonplace/A/B)",
      "commonplace/Picture": "[![](a.webp)](#commonplace/A/B)", "commonplace/Code": "`#commonplace/A/B`", "commonplace/Longer": "[x](#commonplace/A/Bee)",
    };
    expect(linkedFrom(cache, "commonplace", "A/B", ["commonplace/A/B"])).toEqual(["commonplace/Full", "commonplace/Picture", "commonplace/Plain"]);
  });
});
