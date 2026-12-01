import { test, expect } from "vitest";
import { PAGE_CHARS_RE, PAGE_ONE, PAGE_ARABIC, PAGE_AT, pageToken } from "./grammar.ts";

test("PAGE_ONE: arabic or roman, either case, never a mix", () => {
  expect(PAGE_ONE.test("8")).toBe(true);
  expect(PAGE_ONE.test("0042")).toBe(true);
  expect(PAGE_ONE.test("xxiv")).toBe(true);
  expect(PAGE_ONE.test("XXIV")).toBe(true);
  expect(PAGE_ONE.test("x8")).toBe(false);
  expect(PAGE_ONE.test("8x")).toBe(false);
  expect(PAGE_ONE.test("")).toBe(false);
  expect(PAGE_ONE.test("p8")).toBe(false);
});

test("a Stephanus number is a page label, its letter a to e and lower case", () => {
  for (const label of ["2a", "6e", "509d", "1094a"]) {
    expect(PAGE_ONE.test(label)).toBe(true);
    expect(PAGE_AT.exec(pageToken(label) + " rest")?.[1]).toBe(label);
  }
  expect(PAGE_ONE.test("2f")).toBe(false);
  expect(PAGE_ONE.test("2A")).toBe(false);
});

test("a section number is a page label, § and digits", () => {
  for (const label of ["§1", "§29", "§104"]) {
    expect(PAGE_ONE.test(label)).toBe(true);
    expect(PAGE_AT.exec(pageToken(label) + " rest")?.[1]).toBe(label);
  }
  for (const label of ["§", "§9a", "§ix", "9§"]) expect(PAGE_ONE.test(label)).toBe(false);
});

test("PAGE_CHARS_RE: the alphabet without the grammar — what a MIX still passes", () => {
  expect(PAGE_CHARS_RE.test("x8")).toBe(true);
  expect(PAGE_ONE.test("x8")).toBe(false);
  expect(PAGE_CHARS_RE.test("p8")).toBe(false);
  expect(PAGE_CHARS_RE.test("")).toBe(false);
});

test("PAGE_ARABIC: the arabic half alone", () => {
  expect(PAGE_ARABIC.test("12")).toBe(true);
  expect(PAGE_ARABIC.test("xii")).toBe(false);
  expect(PAGE_ARABIC.test("1x")).toBe(false);
});

test("what pageToken writes PAGE_AT reads back, at the start of the text, and a mixed label it does not", () => {
  expect(pageToken("8")).toBe("⟨8⟩");
  for (const label of ["8", "xxiv", "XXIV"]) expect(PAGE_AT.exec(pageToken(label) + " rest")?.[1]).toBe(label);
  expect(PAGE_AT.test(pageToken("x8"))).toBe(false);
  expect(PAGE_AT.test("a" + pageToken("8"))).toBe(false);
});
