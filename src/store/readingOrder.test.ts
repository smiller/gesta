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
  it("names every page it read an order from, with the text it read", () => {
    const { readFrom } = readingOrder(Object.keys(store), text);
    expect(readFrom.get("bookshelf/Doctor Who")).toBe(store["bookshelf/Doctor Who"]);
    expect(readFrom.get("2020-01-02")).toBe(store["2020-01-02"]);
    expect(readFrom.has("commonplace/Zed")).toBe(false);
  });
  it("under one page: everything beneath it, in the same order, the page itself left out", () => {
    expect(readingOrderUnder(Object.keys(store), text, "bookshelf/Doctor Who")).toEqual([
      "bookshelf/Doctor Who/First Doctor", "bookshelf/Doctor Who/First Doctor/1-4 Marco Polo",
      "bookshelf/Doctor Who/Fifth Doctor", "bookshelf/Doctor Who/Eleventh Doctor", "bookshelf/Doctor Who/Eleventh Doctor/33-11 Nightmare in Silver",
    ]);
  });
});
