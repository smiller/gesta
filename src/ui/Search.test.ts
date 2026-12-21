import { describe, it, expect } from "vitest";
import { render } from "svelte/server";
import Search from "./Search.svelte";
import { screenState } from "./screen.svelte.ts";
import { listOf, hovered } from "./resultsListModel.ts";

const none = () => {};
function draw(patch: Partial<ReturnType<typeof screenState>["search"]>): string {
  const screen = screenState(5);
  Object.assign(screen.search, patch);
  return render(Search, { props: { search: screen.search, onToggle: none, onQuery: none, onScope: none, onWalk: none, onEnter: none, onPick: none, onHover: none } }).body;
}
const options = [
  { label: "Everything", scope: { kind: "everything" as const }, group: null },
  { label: "Journal", scope: { kind: "journal" as const }, group: null },
  { label: "Books", scope: { kind: "book" as const, ns: "commonplace", book: "Books" }, group: "Commonplaces" },
];
describe("Search", () => {
  it("closed by default, the scope select grouped, the picked option selected", () => {
    const html = draw({ options, scopeAt: 2 });
    expect(html).toMatch(/<details class="page-search[^"]*">/);
    expect(html).not.toMatch(/<details class="page-search[^"]*" open/);
    expect(html).toMatch(/<optgroup label="Commonplaces">(<!--[^>]*-->)*<option value="2" selected[^>]*>Books/);
  });
  it("open, with rows: the cap line heading them with the link to the page, the where, the marked snippet, the active bar", () => {
    const html = draw({ open: true, query: "sister", options, list: hovered(listOf([
      { result: { date: "2026-09-07", tag: null, nth: 0, snippet: "" }, where: "2026-09-07", runs: [{ text: "her ", mark: false }, { text: "sister", mark: true }], q: "sister", close: false },
      { result: { date: "commonplace", tag: "Books", nth: 0, snippet: "" }, where: "Books", runs: [{ text: "x", mark: false }], q: "sister", close: false },
      { result: { date: "commonplace", tag: "Books", nth: 1, snippet: "" }, where: "Books", runs: [{ text: "y", mark: false }], q: "sister", close: false },
    ], { cap: 2 }), 1) });
    expect(html).toMatch(/<details class="page-search[^"]*" open/);
    expect(html).toMatch(/<li class="hit[^"]*">(<!--[^>]*-->)*<span class="where[^"]*">2026-09-07<\/span>/);
    expect(html).toMatch(/<mark class="[^"]*">sister<\/mark>/);
    expect(html).toMatch(/<li class="hit[^"]*active[^"]*">/);
    expect(html).toMatch(/<li class="count[^"]*">Showing the first 2 matches — narrow your search\.(<!--[^>]*-->)*<a class="as-page[^"]*" href="#search\?q=sister&amp;in=everything"[^>]*>Open as a page<\/a>(<!--[^>]*-->)*<\/li>(<!--[^>]*-->|\s)*<li class="hit/);
  });
  it("on the page, no results list", () => {
    const list = listOf([{ result: { date: "2026-09-07", tag: null, nth: 0, snippet: "" }, where: "2026-09-07", runs: [], q: "sister", close: false }]);
    expect(draw({ open: true, query: "sister", options, list })).toContain("search-results");
    expect(draw({ open: true, page: true, query: "sister", options, list })).not.toContain("search-results");
  });
  it("the empty line", () => {
    expect(draw({ open: true, options, list: listOf([], { empty: "No matches." }) })).toMatch(/<li class="empty[^"]*">No matches\./);
  });
});
