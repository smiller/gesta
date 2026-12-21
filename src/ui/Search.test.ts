import { describe, it, expect } from "vitest";
import { render } from "svelte/server";
import Search from "./Search.svelte";
import { screenState } from "./screen.svelte.ts";
import { listOf, hovered } from "./resultsListModel.ts";

const none = () => {};
function draw(patch: Partial<ReturnType<typeof screenState>["search"]>, page = false): string {
  const screen = screenState(5);
  Object.assign(screen.search, patch);
  if (page) screen.here = { kind: "results", page: { q: "x", scope: "everything" } };
  return render(Search, { props: { search: screen.search, here: screen.here, onToggle: none, onQuery: none, onScope: none, onWalk: none, onEnter: none, onPick: none, onHover: none } }).body;
}
const options = [
  { label: "Everything", scope: { kind: "everything" as const }, group: null },
  { label: "Journal", scope: { kind: "journal" as const }, group: null },
  { label: "Books", scope: { kind: "book" as const, ns: "commonplace", book: "Books" }, group: "Commonplaces" },
];
describe("Search", () => {
  it("closed by default, the scope select grouped, the picked option selected", () => {
    const html = draw({ options, scope: "commonplace/Books" });
    expect(html).toMatch(/<details class="page-search[^"]*">/);
    expect(html).not.toMatch(/<details class="page-search[^"]*" open/);
    expect(html).toMatch(/<optgroup label="Commonplaces">(<!--[^>]*-->)*<option value="2" selected[^>]*>Books/);
  });
  it("open, with rows: the cap line heading them with the link to the page, the where, the marked snippet, the active bar", () => {
    const html = draw({ open: true, query: "sister", options, list: hovered(listOf([
      { result: { date: "2026-09-07", tag: null, at: 0, q: "sister", nth: 0, runs: [{ text: "her ", mark: false }, { text: "sister", mark: true }] }, where: "2026-09-07", close: false },
      { result: { date: "commonplace", tag: "Books", at: 0, q: "sister", nth: 0, runs: [{ text: "x", mark: false }] }, where: "Books", close: false },
      { result: { date: "commonplace", tag: "Books", at: 0, q: "sister", nth: 1, runs: [{ text: "y", mark: false }] }, where: "Books", close: false },
    ], { cap: 2 }), 1) });
    expect(html).toMatch(/<details class="page-search[^"]*" open/);
    expect(html).toMatch(/<li class="hit[^"]*">(<!--[^>]*-->)*<span class="where[^"]*">2026-09-07<\/span>/);
    expect(html).toMatch(/<mark class="[^"]*">sister<\/mark>/);
    expect(html).toMatch(/<li class="hit[^"]*active[^"]*">/);
    expect(html).toMatch(/<li class="count[^"]*">Showing the first 2 matches — narrow your search\.(<!--[^>]*-->)*<a class="as-page[^"]*" href="#search\?q=sister&amp;in=everything"[^>]*>Open as a page \(⌃⌘A\)<\/a>(<!--[^>]*-->)*<\/li>(<!--[^>]*-->|\s)*<li class="hit/);
  });
  it("on the page, no results list", () => {
    const list = listOf([{ result: { date: "2026-09-07", tag: null, at: 0, q: "sister", nth: 0, runs: [] }, where: "2026-09-07", close: false }]);
    expect(draw({ open: true, query: "sister", options, list })).toContain("search-results");
    expect(draw({ open: true, query: "sister", options, list }, true)).not.toContain("search-results");
  });
  it("the empty line", () => {
    expect(draw({ open: true, options, list: listOf([], { empty: "No matches." }) })).toMatch(/<li class="empty[^"]*">No matches\./);
  });
});
