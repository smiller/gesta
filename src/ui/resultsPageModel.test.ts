import { describe, it, expect } from "vitest";
import { placedRows, pageLines } from "./resultsPageModel.ts";
import { screenState, type SearchRow } from "./screen.svelte.ts";
import { listOf } from "./resultsListModel.ts";
import { SCOPE_EVERYTHING } from "../store/search.ts";

const row = (tag: string, close = false): SearchRow => ({ result: { date: "commonplace", tag, at: 0, q: "Harriet", nth: 0, runs: [] }, where: tag, close });
const search = (patch: Partial<ReturnType<typeof screenState>["search"]> = {}) => ({ ...screenState(5).search, options: [{ label: "Everything", scope: SCOPE_EVERYTHING, group: null }], query: " Harriet ", answered: "Harriet", list: listOf([row("A")]), ...patch });

describe("the results page", () => {
  it("splits the rows into exact and close, each keeping its place in the list, so the active row is found in either", () => {
    const placed = placedRows([row("A"), row("B"), row("C", true)]);
    expect([placed.exact.map((x) => [x.r.where, x.i]), placed.close.map((x) => [x.r.where, x.i])]).toEqual([[["A", 0], ["B", 1]], [["C", 2]]]);
  });
  it("is headed by the query answered, else the query as typed, and says the scope searched with the count", () => {
    expect(pageLines(search(), { exact: 1, close: 0 })).toMatchObject({ heading: "“Harriet”", said: "Search in Everything · 1 match" });
    expect(pageLines(search({ answered: null, list: listOf([], { empty: "Still loading…" }) }), { exact: 0, close: 0 })).toMatchObject({ heading: "“Harriet”", said: "Search in Everything" });
  });
  it("says why there are no exact rows: the list's own line first, None. when only close matches were found", () => {
    expect(pageLines(search({ list: listOf([], { empty: "Still loading…" }) }), { exact: 0, close: 0 }).exactEmpty).toBe("Still loading…");
    expect(pageLines(search({ close: "answered" }), { exact: 0, close: 1 }).exactEmpty).toBe("None.");
    expect(pageLines(search(), { exact: 1, close: 0 }).exactEmpty).toBe(null);
  });
  it("has no close section unasked; while pending it says Still to come…, and None. when it found nothing", () => {
    const close = (state: "unasked" | "pending" | "answered", n: number) => pageLines(search({ close: state }), { exact: 1, close: n }).close;
    expect([close("unasked", 0), close("pending", 0)?.empty, close("answered", 0)?.empty, close("answered", 2)?.empty]).toEqual([null, "Still to come…", "None.", null]);
  });
});
