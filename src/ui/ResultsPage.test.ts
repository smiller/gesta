import { describe, it, expect } from "vitest";
import { render } from "svelte/server";
import ResultsPage from "./ResultsPage.svelte";
import { screenState } from "./screen.svelte.ts";
import { listOf, hovered } from "./resultsListModel.ts";
import { searchList } from "./searchModel.ts";
import { entryHash } from "../store/keys.ts";

function draw(patch: Partial<ReturnType<typeof screenState>["search"]>, page = false): string {
  const screen = screenState(5);
  Object.assign(screen.search, patch);
  if (page) screen.here = { kind: "results", page: { q: "x", scope: "everything" } };
  return render(ResultsPage, { props: { search: screen.search, here: screen.here } }).body;
}
const options = [{ label: "Everything", scope: { kind: "everything" as const }, group: null }, { label: "Sir Thomas Browne", scope: { kind: "book" as const, ns: "bookshelf", book: "Browne, Thomas" }, group: "Authors" }];
const rows = [
  { result: { date: "bookshelf", tag: "Browne, Thomas/Religio Medici/1.44", at: 0, q: "Certainly", nth: 0, runs: [{ text: "Certainly", mark: true }, { text: " there", mark: false }] }, where: "Religio Medici › Religio Medici, 1.44", close: false },
  { result: { date: "2022-06-01", tag: null, at: 0, q: "Certainly", nth: 1, runs: [] }, where: "2022-06-01", close: false },
];
describe("the results page", () => {
  it("drawn only as the page: the query its rows answer as the heading, the scope and the count under it, the exact matches as links to their passages, the active one marked", () => {
    expect(draw({ open: true, query: "Certainly", list: listOf(rows) })).not.toContain("results-page");
    const html = draw({ open: true, query: "Certainly ", answered: "Certainly", options, scope: "bookshelf/Browne, Thomas", list: hovered(listOf(rows), 1) }, true);
    expect(html).toMatch(/<h1[^>]*>“Certainly”<\/h1>/);
    expect(html).toMatch(/<p class="said[^"]*">Search in Sir Thomas Browne · 2 matches<\/p>/);
    expect(html).toMatch(/<h2[^>]*>Exact matches<\/h2>/);
    const href = (h: string) => h.replace(/&/g, "&amp;").replace(/[?]/g, "\\?");
    expect(html).toMatch(new RegExp(`<li class="hit[^"]*">\\s*<a href="${href(entryHash("bookshelf", "Browne, Thomas/Religio Medici/1.44", { q: "Certainly", nth: 0 }))}"[^>]*><span class="where[^"]*">Religio Medici › Religio Medici, 1.44</span>`));
    expect(html).toMatch(/<mark[^>]*>Certainly<\/mark>/);
    expect(html).toMatch(new RegExp(`<li class="hit[^"]*active[^"]*">\\s*<a href="${href(entryHash("2022-06-01", null, { q: "Certainly", nth: 1 }))}"`));
  });
  it("its empty line, and the query as typed while unanswered", () => {
    const html = draw({ open: true, query: " mercy ", answered: null, options, list: listOf([], { empty: "Still loading…" }) }, true);
    expect(html).toMatch(/<h1[^>]*>“mercy”<\/h1>/);
    expect(html).toMatch(/<p class="empty[^"]*">Still loading…<\/p>/);
  });
});
describe("the results page's close matches", () => {
  const close = { result: { date: "bookshelf", tag: "Browne, Thomas/Religio Medici/2.6", at: 0, q: "with imbraces", nth: 1, runs: [{ text: "imbraces", mark: true }] }, where: "Religio Medici › Religio Medici, 2.6", close: true };
  it("under their own heading and its note, below the exact matches, each linked to its own words; none, or still to come, said so", () => {
    const html = draw({ open: true, query: "x", answered: "x", close: "answered", options, list: searchList([], [close], "answered") }, true);
    expect(html).toMatch(/<h2[^>]*>Exact matches<\/h2>(<!--[^>]*-->|\s)*<p class="empty[^"]*">None\.<\/p>/);
    expect(html).toMatch(/<h2[^>]*>Close matches<\/h2>\s*<p class="note[^"]*">The same words, but for punctuation, spelling or words left out; what differs is unmarked\.<\/p>/);
    expect(html).toContain(`<a href="${entryHash("bookshelf", "Browne, Thomas/Religio Medici/2.6", { q: "with imbraces", nth: 1 }).replace(/&/g, "&amp;")}"`);
    expect(html.indexOf("Exact matches")).toBeLessThan(html.indexOf("Close matches"));
    expect(draw({ open: true, query: "x", answered: "x", close: "pending", options, list: searchList([rows[0]], [], "pending") }, true)).toMatch(/<p class="empty[^"]*">Still to come…<\/p>/);
    expect(draw({ open: true, query: "x", answered: "x", close: "answered", options, list: searchList([rows[0]], [], "answered") }, true)).toMatch(/Close matches<\/h2>\s*<p class="note[^"]*">[^<]*<\/p>(<!--[^>]*-->|\s)*<p class="empty[^"]*">None\.<\/p>/);
    expect(draw({ open: true, query: "x", answered: "x", close: "unasked", options, list: searchList([rows[0]], [], "unasked") }, true)).not.toContain("Close matches");
  });
});
