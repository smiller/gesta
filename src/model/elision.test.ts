import { test, expect } from "vitest";
import { elideRange } from "./elision.ts";

test("elideRange: Chicago 9.61's bands, the last one narrowed", () => {
  expect(elideRange(7, 7)).toBe("7");
  expect(elideRange(3, 10)).toBe("3-10");
  expect(elideRange(96, 101)).toBe("96-101");
  expect(elideRange(100, 104)).toBe("100-104");
  expect(elideRange(100, 199)).toBe("100-199");
  expect(elideRange(1000, 1001)).toBe("1000-1001");
  expect(elideRange(101, 108)).toBe("101-8");
  expect(elideRange(604, 606)).toBe("604-6");
  expect(elideRange(1104, 1105)).toBe("1104-5");
  expect(elideRange(254, 255)).toBe("254-55");
  expect(elideRange(254, 267)).toBe("254-67");
  expect(elideRange(151, 199)).toBe("151-99");
  expect(elideRange(249, 250)).toBe("249-50");
  expect(elideRange(1110, 1119)).toBe("1110-19");
  expect(elideRange(321, 328)).toBe("321-28");
  expect(elideRange(498, 532)).toBe("498-532");
  expect(elideRange(1087, 1136)).toBe("1087-1136");
  expect(elideRange(999, 1000)).toBe("999-1000");
  expect(elideRange(100, 101)).toBe("100-101");
  expect(elideRange(11564, 11615)).toBe("11564-11615");
});
