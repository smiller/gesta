import { describe, it, expect } from "vitest";
import { render } from "svelte/server";
import { createRawSnippet } from "svelte";
import ResultList from "./ResultList.svelte";
import { listOf, hovered } from "./resultsListModel.ts";

const none = () => {};
const row = createRawSnippet((r: () => { title: string }) => ({ render: () => "<span>" + r().title + "</span>" }));
const draw = (p: { rows?: { title: string }[]; active?: number; empty?: string }) => {
  const list = listOf(p.rows ?? [], { empty: p.empty });
  return render(ResultList, { props: { name: "title-results", list: p.active === undefined ? list : hovered(list, p.active), key: (r: { title: string }) => r.title, onPick: none, onHover: none, row } }).body;
};

describe("a results list", () => {
  it("a row for each match drawn by its caller, the active one marked, under its count", () => {
    const html = draw({ rows: [{ title: "Dalek" }, { title: "The Daleks" }], active: 1 });
    expect(html).toMatch(/<ul class="[^"]*title-results[^"]*"[^>]*>(<!--[^>]*-->)*<li class="count[^"]*">2 matches(<!--[^>]*-->)*<\/li>/);
    expect(html).toMatch(/<li class="hit[^"]*">(<!--[^>]*-->)*<span>Dalek<\/span>/);
    expect(html).toMatch(/<li class="hit[^"]*active[^"]*">(<!--[^>]*-->)*<span>The Daleks<\/span>/);
    expect(html).not.toContain("hidden");
  });
  it("the line saying nothing matched stands before any row; with no row and no line the list is hidden", () => {
    expect(draw({ empty: "No matches." })).toMatch(/<ul class="[^"]*title-results[^"]*">(<!--[^>]*-->|\s)*<li class="empty[^"]*">No matches\./);
    expect(draw({})).toMatch(/<ul class="[^"]*title-results[^"]*" hidden/);
  });
});
