import { describe, it, expect } from "vitest";
import { listOf, noList, walked, hovered, activeRow, listShown, activeReveal } from "./resultsListModel.ts";

const odes = (n: number): string[] => Array.from({ length: n }, (_, i) => "Ode " + (i + 1));

describe("a results list", () => {
  it("counts its rows: one match, many with a thousands comma, none for no rows", () => {
    expect(listOf(["a"]).count).toBe("1 match");
    expect(listOf(odes(1288)).count).toBe("1,288 matches");
    expect(listOf([]).count).toBe("");
  });
  it("past its cap keeps the first rows and says so in the count", () => {
    const l = listOf(odes(10001), { cap: 10000 });
    expect([l.rows.length, l.count]).toEqual([10000, "Showing the first 10,000 matches — narrow your search."]);
    expect(listOf(odes(10000), { cap: 10000 }).count).toBe("10,000 matches");
  });
  it("shows the empty line it is given only while it has no rows", () => {
    expect(listOf([], { empty: "No matches." }).empty).toBe("No matches.");
    expect(listOf(["a"], { empty: "No matches." }).empty).toBe("");
    expect(noList).toEqual({ rows: [], active: -1, count: "", empty: "" });
  });
  it("answers with its first row active, or the row it is asked to keep while that row is still there", () => {
    expect(listOf(odes(5)).active).toBe(0);
    expect(listOf(odes(5), { keep: (r) => r === "Ode 4" }).active).toBe(3);
    expect(listOf(odes(5), { keep: (r) => r === "Ode 9" }).active).toBe(0);
    expect(listOf([], { keep: () => true }).active).toBe(-1);
  });
  it("walks round at either end, and a list with no rows stays where it is", () => {
    const l = listOf(odes(3));
    expect(walked(l, -1).active).toBe(2);
    expect(walked(walked(walked(l, 1), 1), 1).active).toBe(0);
    expect(walked(noList, 1)).toEqual(noList);
  });
  it("makes the row under the pointer active, and names the active row or none", () => {
    const l = listOf(odes(3));
    expect(activeRow(hovered(l, 2))).toBe("Ode 3");
    expect(activeRow(noList)).toBeNull();
  });
  it("publishes how many rows, which is active, and its two lines", () => {
    expect(listShown(listOf(odes(2)))).toEqual({ rows: 2, active: 0, count: "2 matches", empty: "" });
    expect(listShown(listOf([], { empty: "No matches." }))).toEqual({ rows: 0, active: -1, count: "", empty: "No matches." });
  });
});

describe("revealing the active row", () => {
  it("reveals a row the keys made active, never one the pointer moved onto, and none when none is active", () => {
    const a = { n: 1 }, b = { n: 2 };
    expect([activeReveal()([a, b], 1), activeReveal()([a, b], 1, true), activeReveal()([a, b], -1)]).toEqual([1, null, null]);
  });
  it("reveals the active row only when it is another row than last time: rows added after it, the close matches arriving, leave a reader's scroll", () => {
    const a = { n: 1 }, b = { n: 2 }, c = { n: 3 };
    const reveal = activeReveal();
    expect([reveal([a, b], 0), reveal([a, b, c], 0), reveal([a, b], 1), reveal([{ n: 2 }, b], 0)]).toEqual([0, null, 1, 0]);
  });
});
