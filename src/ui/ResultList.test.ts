import { describe, it, expect } from "vitest";
import { render } from "svelte/server";
import { createRawSnippet } from "svelte";
import ResultList from "./ResultList.svelte";

const none = () => {};
const row = createRawSnippet((r: () => { title: string }) => ({ render: () => "<span>" + r().title + "</span>" }));
const draw = (p: { rows?: { title: string }[]; active?: number; empty?: string; head?: string }) =>
  render(ResultList, { props: { name: "title-results", rows: p.rows ?? [], key: (r: { title: string }) => r.title, active: p.active ?? -1, empty: p.empty, head: p.head, onPick: none, onHover: none, row } }).body;

describe("a results list", () => {
  it("a row for each match drawn by its caller, the active one marked, under the line heading it when one is given", () => {
    const html = draw({ rows: [{ title: "Dalek" }, { title: "The Daleks" }], active: 1, head: "2 matches" });
    expect(html).toMatch(/<ul class="[^"]*title-results[^"]*"[^>]*>(<!--[^>]*-->)*<li class="count[^"]*">2 matches<\/li>/);
    expect(html).toMatch(/<li class="hit[^"]*">(<!--[^>]*-->)*<span>Dalek<\/span>/);
    expect(html).toMatch(/<li class="hit[^"]*active[^"]*">(<!--[^>]*-->)*<span>The Daleks<\/span>/);
    expect(html).not.toContain("hidden");
    expect(draw({ rows: [{ title: "Dalek" }] })).not.toContain("count");
  });
  it("the line saying nothing matched stands before any row; with no row and no line the list is hidden", () => {
    expect(draw({ empty: "No matches." })).toMatch(/<ul class="[^"]*title-results[^"]*">(<!--[^>]*-->|\s)*<li class="empty[^"]*">No matches\./);
    expect(draw({})).toMatch(/<ul class="[^"]*title-results[^"]*" hidden/);
  });
});
