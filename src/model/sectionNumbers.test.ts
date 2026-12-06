import { test, expect } from "vitest";
import { isSectionNumber, sectionDigits, askedSection, sectionRun, sectionSpans } from "./sectionNumbers.ts";

test("a section number is § and digits", () => {
  for (const label of ["§1", "§9", "§29", "§104"]) expect(isSectionNumber(label)).toBe(true);
  for (const label of ["9", "§", "§9a", "§ 9", "§ix", "9§", "2a", ""]) expect(isSectionNumber(label)).toBe(false);
});

test("a section number's digits are what the gutter and a reference show", () => {
  expect(sectionDigits("§9")).toBe("9");
  expect(sectionDigits("§104")).toBe("104");
});

test("an ask is the digits, with or without its §, trimmed, a leading zero dropped; anything else is not a number", () => {
  expect(askedSection(" 15 ")).toEqual({ kind: "section", label: "§15", asked: "15" });
  expect(askedSection("§15")).toEqual({ kind: "section", label: "§15", asked: "15" });
  expect(askedSection("09")).toEqual({ kind: "section", label: "§9", asked: "9" });
  expect(askedSection("   ")).toEqual({ kind: "nothing" });
  for (const typed of ["xiv", "15a", "p. 15", "6.9"]) expect(askedSection(" " + typed)).toEqual({ kind: "notANumber", typed });
});

test("a run is named by its digits, joined with a hyphen", () => {
  expect(sectionRun("§9")).toBe("9");
  expect(sectionRun("§9", null)).toBe("9");
  expect(sectionRun("§9", "§9")).toBe("9");
  expect(sectionRun("§9", "§12")).toBe("9-12");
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
