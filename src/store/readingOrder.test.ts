import { describe, it, expect } from "vitest";
import { readingOrder, readingOrderUnder } from "./readingOrder.ts";

const store: Record<string, string> = {
  "bookshelf/Doctor Who": "# Doctor Who\n\n- [First Doctor](#bookshelf/Doctor%20Who/First%20Doctor)\n- [Fifth Doctor](#bookshelf/Doctor%20Who/Fifth%20Doctor)\n- [Eleventh Doctor](#bookshelf/Doctor%20Who/Eleventh%20Doctor)\n",
  "bookshelf/Doctor Who/Eleventh Doctor": "# Eleventh Doctor",
  "bookshelf/Doctor Who/Eleventh Doctor/33-11 Nightmare in Silver": "# Nightmare in Silver",
  "bookshelf/Doctor Who/Fifth Doctor": "# Fifth Doctor",
  "bookshelf/Doctor Who/First Doctor": "# First Doctor",
  "bookshelf/Doctor Who/First Doctor/1-4 Marco Polo": "# Marco Polo",
  "bookshelf/Abelard/Letters/2020-01-02": "a letter",
  "bookshelf/Abelard/Letters/2020-01-05": "a later letter",
  "commonplace/Zed": "z",
  "commonplace/Books": "# Books",
  "commonplace/Books/10": "ten",
  "commonplace/Books/2": "two",
  "2020-01-02": "# A day\n\n- [b](#2020-01-02/b)\n- [a](#2020-01-02/a)\n",
  "2020-01-02/a": "a",
  "2020-01-02/b": "b",
  "2020-01-03": "the next day",
  "2019-12-31/lone": "a tag on a day with no entry of its own",
};
const text = (k: string): string => store[k] ?? "";

describe("the store in reading order", () => {
  it("commonplaces, then the bookshelf, each by name; inside each, the order its pages list; then the days newest first, each followed by its own", () => {
    expect(readingOrder(Object.keys(store), text).order).toEqual([
      "commonplace/Books", "commonplace/Books/2", "commonplace/Books/10", "commonplace/Zed",
      "bookshelf/Abelard/Letters/2020-01-05", "bookshelf/Abelard/Letters/2020-01-02",
      "bookshelf/Doctor Who", "bookshelf/Doctor Who/First Doctor", "bookshelf/Doctor Who/First Doctor/1-4 Marco Polo",
      "bookshelf/Doctor Who/Fifth Doctor", "bookshelf/Doctor Who/Eleventh Doctor", "bookshelf/Doctor Who/Eleventh Doctor/33-11 Nightmare in Silver",
      "2020-01-03", "2020-01-02", "2020-01-02/b", "2020-01-02/a", "2019-12-31/lone",
    ]);
  });
  it("stands until a page it read an order from moves, or an entry under one gains or loses its text", () => {
    const poet: Record<string, string> = { "bookshelf/Poet": "- [Odes](#bookshelf/Poet/Odes)\n- [Elegies](#bookshelf/Poet/Elegies)\n", "bookshelf/Poet/Odes": "o", "bookshelf/Poet/Elegies": "e", "bookshelf/Poet/Letters": "" };
    const after = (k: string, md: string): boolean => { const now = { ...poet }, { stands } = readingOrder(Object.keys(now), (x) => now[x]); now[k] = md; return stands(); };
    expect(after("bookshelf/Poet/Odes", "o, edited")).toBe(true);
    expect(after("bookshelf/Poet", "no list")).toBe(false);
    expect(after("bookshelf/Poet/Letters", "dear")).toBe(false);
    expect(after("bookshelf/Poet/Odes", " ")).toBe(false);
  });
  it("a key with an empty part is placed once, like any other", () => {
    const odd = ["2020-01-02", "2020-01-02/foo/", "2020-01-02//x", "commonplace/Books", "commonplace//y"];
    expect(readingOrder(odd, () => "t").order.slice().sort()).toEqual(odd.slice().sort());
  });
  it("under one page: everything beneath it, in the same order, the page itself left out", () => {
    expect(readingOrderUnder(Object.keys(store), text, "bookshelf/Doctor Who")).toEqual([
      "bookshelf/Doctor Who/First Doctor", "bookshelf/Doctor Who/First Doctor/1-4 Marco Polo",
      "bookshelf/Doctor Who/Fifth Doctor", "bookshelf/Doctor Who/Eleventh Doctor", "bookshelf/Doctor Who/Eleventh Doctor/33-11 Nightmare in Silver",
    ]);
  });
});
