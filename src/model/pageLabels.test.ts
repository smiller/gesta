import { test, expect } from "vitest";
import { pageLabelKind, runOf, runName, labelAttrs, aloneKind, stephanusPage, askedStephanus, sectionDigits, askedSection, sectionSpans } from "./pageLabels.ts";

test("a Stephanus number is a page's digits and one letter, a to e, lower case", () => {
  for (const label of ["2a", "6e", "509d", "1094a"]) expect(pageLabelKind(label)).toBe("stephanus");
  for (const label of ["2", "xiv", "2f", "2A", "2ab", "a2", ""]) expect(pageLabelKind(label)).not.toBe("stephanus");
});
test("a section number is § and digits", () => {
  for (const label of ["§1", "§9", "§29", "§104"]) expect(pageLabelKind(label)).toBe("section");
  for (const label of ["9", "§", "§9a", "§ 9", "§ix", "9§", "2a", ""]) expect(pageLabelKind(label)).not.toBe("section");
});
test("any other page label is a page", () => {
  for (const label of ["8", "xii", "022", "§9a"]) expect(pageLabelKind(label)).toBe("page");
});

test("a Stephanus number's page is its digits", () => {
  expect(stephanusPage("6d")).toBe("6");
  expect(stephanusPage("509d")).toBe("509");
});
test("a section number's digits are what the gutter and a reference show", () => {
  expect(sectionDigits("§9")).toBe("9");
  expect(sectionDigits("§104")).toBe("104");
});

test("a Stephanus ask is a Stephanus number or a page, case-blind and trimmed; anything else is not a number", () => {
  expect(askedStephanus(" 6D ")).toEqual({ kind: "number", asked: "6d", page: "6" });
  expect(askedStephanus("6")).toEqual({ kind: "page", asked: "6", page: "6" });
  expect(askedStephanus("   ")).toEqual({ kind: "nothing" });
  for (const typed of ["6f", "xiv", "p. 6", "6dd"]) expect(askedStephanus(" " + typed)).toEqual({ kind: "notANumber", typed });
});
test("a section ask is the digits, with or without its §, trimmed, a leading zero dropped; anything else is not a number", () => {
  expect(askedSection(" 15 ")).toEqual({ kind: "section", label: "§15", asked: "15" });
  expect(askedSection("§15")).toEqual({ kind: "section", label: "§15", asked: "15" });
  expect(askedSection("09")).toEqual({ kind: "section", label: "§9", asked: "9" });
  expect(askedSection("   ")).toEqual({ kind: "nothing" });
  for (const typed of ["xiv", "15a", "p. 15", "6.9"]) expect(askedSection(" " + typed)).toEqual({ kind: "notANumber", typed });
});

const named = (from: string, to?: string | null): string => runName(runOf(from, to));
test("a Stephanus run is named bare: alone, by its last letter on one page, whole across pages", () => {
  expect(named("2a")).toBe("2a");
  expect(named("2a", null)).toBe("2a");
  expect(named("2a", "2a")).toBe("2a");
  expect(named("2a", "2c")).toBe("2a-c");
  expect(named("2d", "3a")).toBe("2d-3a");
  expect(named("9e", "10a")).toBe("9e-10a");
  expect(named("509d", "510b")).toBe("509d-510b");
});
test("a section run is named by its digits, joined with a hyphen", () => {
  expect(named("§9")).toBe("9");
  expect(named("§9", null)).toBe("9");
  expect(named("§9", "§9")).toBe("9");
  expect(named("§9", "§12")).toBe("9-12");
});
test("a run of pages takes p. or pp.; arabic elides, roman and zero-padded never", () => {
  expect(named("8")).toBe("p. 8");
  expect(named("8", "8")).toBe("p. 8");
  expect(named("254", "255")).toBe("pp. 254-55");
  expect(named("xii", "xv")).toBe("pp. xii-xv");
  expect(named("022")).toBe("p. 022");
  expect(named("007", "009")).toBe("pp. 007-009");
});
test("a run is one kind: one ending on a label of another kind ends at its start", () => {
  expect(runOf("§9", "23")).toEqual({ kind: "section", from: "§9", to: "§9" });
  expect(runOf("23", "§9")).toEqual({ kind: "page", from: "23", to: "23" });
  expect(runOf("2a", "xiv")).toEqual({ kind: "stephanus", from: "2a", to: "2a" });
  expect(runOf("2a", "2")).toEqual({ kind: "stephanus", from: "2a", to: "2a" });
  expect(runOf("2a", "2c")).toEqual({ kind: "stephanus", from: "2a", to: "2c" });
  expect(runOf("8")).toEqual({ kind: "page", from: "8", to: "8" });
});

test("the gutter is told a Stephanus number and a section's digits; a page, nothing", () => {
  expect(labelAttrs("2a")).toEqual({ "data-stephanus": "" });
  expect(labelAttrs("§9")).toEqual({ "data-section": "9" });
  expect(labelAttrs("138")).toEqual({});
});

test("an entry holding Stephanus numbers goes by them, else one holding sections by those; pages ask for nothing alone", () => {
  expect(aloneKind(["2a", "§9", "8"])).toEqual({ kind: "stephanus", box: "Go to passage" });
  expect(aloneKind(["8", "§9"])).toEqual({ kind: "section", box: "Go to section" });
  expect(aloneKind(["8", "xii"])).toBe(null);
  expect(aloneKind([])).toBe(null);
});

test("the sections an entry holds are named as runs of consecutive numbers, with en dashes and commas", () => {
  expect(sectionSpans(["§1", "§2", "§3", "§4", "§8", "§9", "§29"])).toBe("1–4, 8–9, 29");
  expect(sectionSpans(["§1", "§2", "§3", "§4", ...Array.from({ length: 22 }, (_, i) => "§" + (i + 8))])).toBe("1–4, 8–29");
  expect(sectionSpans(["§5"])).toBe("5");
});
test("the sections are named in their numbers' order, whatever order the rows hold them in", () => {
  expect(sectionSpans(["§13", "§15", "§14", "§2"])).toBe("2, 13–15");
});
test("a section labelled in both columns is named once", () => {
  expect(sectionSpans(["§9", "§9", "§14", "§14", "§15", "§15"])).toBe("9, 14–15");
});
