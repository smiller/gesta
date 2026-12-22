import { test, expect } from "vitest";
import { corrected, departs, nearestLine, pageReading, restoredWords, tallied, type Tally } from "./miltonRun.ts";

test("pageReading: the line read on the page where there is one, refused when the scans' line is another", () => {
  expect(pageReading({ a: "Of Man’s first disobedience" }, "a", "Of Mans first disobedience")).toBe("Of Man’s first disobedience");
  expect(pageReading({}, "a", "anything")).toBe(undefined);
  expect(() => pageReading({ a: "Of Man’s first disobedience" }, "a", "Sing, Heavenly Muse")).toThrow("a: the line read on the page is not this one");
});
test("corrected: only the line's own readings, each struck off, one whose words are not there refused", () => {
  const unread = new Set(["x", "y"]);
  expect(corrected("this leavy labyrinth", "x", [{ at: "x", from: "leavy", to: "leafy" }, { at: "y", from: "this", to: "that" }], unread)).toBe("this leafy labyrinth");
  expect([...unread]).toEqual(["y"]);
  expect(() => corrected("no such", "x", [{ at: "x", from: "leavy", to: "leafy" }], unread)).toThrow('x: no "leavy"');
});
test("restoredWords: a whole word alone, never part of another, each told", () => {
  const made: string[] = [];
  expect(restoredWords("other the", "1.1", [{ from: "the", to: "thy" }], (r) => made.push(r.to))).toBe("other thy");
  expect(made).toEqual(["thy"]);
  expect(() => restoredWords("other", "1.1", [{ from: "the", to: "thy" }], () => {})).toThrow('1.1: no "the"');
});
test("tallied: a line the scans agree on is counted; one settled by the witness is not one read on the page; one still disputed is", () => {
  const t: Tally = { counts: { agreed: 0, read: 0 }, unconfirmed: [], seenRows: [], disputed: [] };
  const line = { text: "" } as Tally["disputed"][number]["line"], d = { line: 1, a: "a", b: "b", chose: "a" };
  tallied(t, { id: "1", text: "x", decisions: [], line });
  tallied(t, { id: "2", text: "x", decisions: [{ ...d, why: "the witness's word" }], line });
  tallied(t, { id: "3", text: "x", decisions: [{ ...d, why: "UNCONFIRMED" }], line });
  tallied(t, { id: "4", text: "x", decisions: [{ ...d, b: "", why: "UNSETTLED" }], line });
  expect(t.counts).toEqual({ agreed: 1, read: 1 });
  expect(t.unconfirmed).toEqual(["3: a"]);
  expect(t.disputed.map((x) => x.label)).toEqual(["4\nx\na / — → a"]);
});
test("nearestLine: the likest line within the span, the first of equals; none when nothing is like it", () => {
  const lines = ["Sing Heavenly Muse", "Of Mans First Disobedience", "Of Mans First Disobedience"];
  expect(nearestLine(lines, 0, 3, "Of Man’s first disobedience")).toBe(1);
  expect(nearestLine(lines, 0, 1, "Of Man’s first disobedience")).toBe(null);
  expect(nearestLine(lines, 3, 8, "anything")).toBe(null);
});
test("departs: a word with none near it in the other line, on either side; spelling alone is not one", () => {
  expect(departs(["the", "Shepherd"], ["the", "Shepheard"])).toBe(false);
  expect(departs(["flat", "sea"], ["salt", "sea"])).toBe(true);
  expect(departs(["sea"], ["sea", "there"])).toBe(true);
});
