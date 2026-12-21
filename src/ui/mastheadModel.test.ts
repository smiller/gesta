import { describe, it, expect, test } from "vitest";
import { mastheadModel, menuRows, searchPageMasthead } from "./mastheadModel.ts";
import { rootLabel } from "./rootListing.ts";
import { journalOf } from "../store/headings.ts";
import { prettyDate } from "../store/keys.ts";

const cache: Record<string, string> = {
  "2026-09-07": "# A titled day\n\ntext",
  "2026-09-07/Ideas": "ideas",
  "2026-09-07/Zed": "z",
  "2026-09-06": "untitled",
  "2026-09-06/Only": "o",
  "commonplace/Books": "# Books\n\nthe list",
  "commonplace/Books/Essay": "# The essay's title\n\nbody",
  "commonplace/Books/Deep/Down": "no heading",
  "bookshelf/Milton, John": "# John Milton\n\n- Paradise Lost",
  "bookshelf/Milton, John/Paradise Lost/1": "# Book 1\n\n::: verse\nOf Man's first disobedience\n:::",
  "bookshelf/Spenser, Edmund": "# Edmund Spenser",
  "bookshelf/Spenser, Edmund/The Faerie Queene": "# The Faerie Queene",
  "bookshelf/Spenser, Edmund/The Faerie Queene/1.1": "# Book I, Canto i",
  "bookshelf/Spenser, Edmund/The Faerie Queene/1.pr": "# Book I, Proem",
};
const keys = Object.keys(cache);
const journal = journalOf(cache);
const TODAY = "2026-09-07";
const m = (date: string, tag: string | null = null) => mastheadModel(date, tag, { keys, journal, today: TODAY });

describe("a day", () => {
  it("today's main entry: the era and the date, no link, its # heading as the title, every tag", () => {
    const x = m("2026-09-07");
    expect(x.crumbs).toEqual([{ text: "Today — " + prettyDate("2026-09-07"), href: null, title: "" }]);
    expect(x.leaf).toBeNull();
    expect(x.title).toBe("A titled day");
    expect(x.tags).toEqual([{ text: "Ideas", href: "#2026-09-07/Ideas" }, { text: "Zed", href: "#2026-09-07/Zed" }]);
    expect(x.showToday).toBe(false);
  });
  it("a past day without a heading: no title row; a future day reads Future", () => {
    const x = m("2026-09-06");
    expect(x.crumbs[0].text).toMatch(/^Past — /);
    expect(x.title).toBe("");
    expect(x.showToday).toBe(true);
    expect(m("2027-01-01").crumbs[0].text).toMatch(/^Future — /);
    expect(m("2027-01-01").tags).toEqual([]);
  });
  it("a tagged entry: the date links back, the tag is the leaf, the siblings list without it", () => {
    const x = m("2026-09-07", "Ideas");
    expect(x.crumbs).toEqual([{ text: "Today — " + prettyDate("2026-09-07"), href: "#2026-09-07", title: "Back to the main entry" }]);
    expect(x.leaf).toBe("Ideas");
    expect(x.title).toBe("");
    expect(x.tags).toEqual([{ text: "Zed", href: "#2026-09-07/Zed" }]);
  });
  it("an unregistered open tag shows in the crumb for free", () => {
    const x = m("2026-09-06", "New");
    expect(x.leaf).toBe("New");
    expect(x.tags).toEqual([{ text: "Only", href: "#2026-09-06/Only" }]);
  });
});

describe("a page", () => {
  it("a top-level commonplace: its own name, bold, alone — no crumb, no title, no tags", () => {
    const x = m("commonplace", "Books");
    expect(x.crumbs).toEqual([]);
    expect(x.leaf).toBe("Books");
    expect(x.title).toBe("");
    expect(x.tags).toEqual([]);
    expect(x.showToday).toBe(true);
  });
  it("a sub-entry: the parent crumb links back, the leaf is its name, the title its first heading", () => {
    const x = m("commonplace", "Books/Essay");
    expect(x.crumbs).toEqual([{ text: "Books", href: "#commonplace/Books", title: "Back to Books" }]);
    expect(x.leaf).toBe("Essay");
    expect(x.title).toBe("The essay's title");
  });
  it("deeper down every ancestor is its own link; a headingless sub-entry takes no title row", () => {
    const x = m("commonplace", "Books/Deep/Down");
    expect(x.crumbs).toEqual([
      { text: "Books", href: "#commonplace/Books", title: "Back to Books" },
      { text: "Deep", href: "#commonplace/Books/Deep", title: "Back to Deep" },
    ]);
    expect(x.leaf).toBe("Down");
    expect(x.title).toBe("");
  });
});

describe("the bookshelf", () => {
  it("a root reads as its own heading, in the crumb as in the leaf", () => {
    expect(rootLabel("bookshelf", "Milton, John", journal)).toBe("John Milton");
    expect(rootLabel("commonplace", "Books", journal)).toBe("Books");
    expect(rootLabel("bookshelf", "Nobody", journal)).toBe("Nobody");
    expect(m("bookshelf", "Milton, John").leaf).toBe("John Milton");
    const x = m("bookshelf", "Milton, John/Paradise Lost/1");
    expect(x.crumbs.map((c) => c.text)).toEqual(["John Milton", "Paradise Lost"]);
    expect(x.crumbs[0].href).toBe("#bookshelf/Milton%2C%20John");
    expect(x.leaf).toBe("1");
    expect(x.title).toBe("Book 1");
  });
});

describe("the panels", () => {
  it("a namespace's roots as rows, labelled as roots are, in key order", () => {
    expect(menuRows("commonplace", keys, journal)).toEqual([{ text: "Books", href: "#commonplace/Books" }]);
    expect(menuRows("bookshelf", keys, journal)).toEqual([{ text: "John Milton", href: "#bookshelf/Milton%2C%20John" }, { text: "Edmund Spenser", href: "#bookshelf/Spenser%2C%20Edmund" }]);
    expect(menuRows("nowhere", keys, journal)).toEqual([]);
  });
  it("the bookshelf on its shelves: a heading row per shelf, its authors set in under it; the shelves entry never an author", () => {
    const c = { "bookshelf/Horace": "# Horace", "bookshelf/Milton, John": "# John Milton", "bookshelf/Shelves": "# Shelves\n\n## Latin\n- [Horace](#bookshelf/Horace)\n\n## English\n" };
    expect(menuRows("bookshelf", Object.keys(c), journalOf(c), c["bookshelf/Shelves"])).toEqual([
      { text: "Latin", href: "", shelf: true },
      { text: "Horace", href: "#bookshelf/Horace", shelved: true },
      { text: "English", href: "", shelf: true },
      { text: "John Milton", href: "#bookshelf/Milton%2C%20John", shelved: true },
    ]);
    expect(menuRows("bookshelf", Object.keys(c), journalOf(c))).toEqual([{ text: "Horace", href: "#bookshelf/Horace" }, { text: "John Milton", href: "#bookshelf/Milton%2C%20John" }]);
  });
});

test("the results page's masthead names the page and offers none of an entry's buttons", () => {
  const m = searchPageMasthead();
  expect([m.crumbs, m.leaf, m.title, m.tags, m.showToday]).toEqual([[], "Search results", "", [], true]);
  expect([m.buttons.canCreate, m.buttons.canEdit]).toEqual([false, false]);
});
