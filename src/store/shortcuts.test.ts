import { test, expect } from "vitest";
import { parseShortcuts, filterShortcuts, combinedLines } from "./shortcuts.ts";

test("parseShortcuts: one row per line, split on the FIRST colon, comments and colon-less lines skipped", () => {
  expect(parseShortcuts("# a comment\n\nsig: Sean Miller \nurl:https://x.test/a:b\n :nocode\nnocolon\ndup: one\ndup: two\r\nlast:  two spaces")).toEqual([
    { code: "sig", expansion: "Sean Miller " },
    { code: "url", expansion: "https://x.test/a:b" },
    { code: "dup", expansion: "one" },
    { code: "dup", expansion: "two" },
    { code: "last", expansion: " two spaces" },
  ]);
  expect(parseShortcuts("")).toEqual([]);
  expect(parseShortcuts(null)).toEqual([]);
  expect(parseShortcuts("M: a\nm: b")).toEqual([{ code: "M", expansion: "a" }, { code: "m", expansion: "b" }]);
  expect(parseShortcuts(" M : x")[0].code).toBe("M");
});
test("filterShortcuts: a case-sensitive prefix on the code; an empty query is the whole list", () => {
  const list = parseShortcuts("ab: 1\nAb: 2\nabc: 3\nb: 4");
  expect(filterShortcuts(list, "")).toBe(list);
  expect(filterShortcuts(list, "ab").map((s) => s.expansion)).toEqual(["1", "3"]);
  expect(filterShortcuts(list, "A").map((s) => s.expansion)).toEqual(["2"]);
  const SC = parseShortcuts("M: a\nmd: b\nme: c\nka: d");
  expect(filterShortcuts(SC, "m").map((s) => s.code)).toEqual(["md", "me"]);
  expect(filterShortcuts(SC, "d").length).toBe(0);
});

test("combinedLines: what each side changed since the base stands, a line changed on both sides standing twice", () => {
  const base = "# mine\nma: Marcus\nbo: Boethius\n\nke: Keats";
  const cases: [string, string, string, string][] = [
    ["nothing changed there", "ma: Marcus", base, "ma: Marcus"],
    ["added there, after the line it follows", base + "\nte: Tennyson", "# mine\nma: Marcus\nvi: Virgil\nbo: Boethius\n\nke: Keats", "# mine\nma: Marcus\nvi: Virgil\nbo: Boethius\n\nke: Keats\nte: Tennyson"],
    ["added there at the head and the end", base, "aa: first\n" + base + "\nzz: last\nzy: later", "aa: first\n" + base + "\nzz: last\nzy: later"],
    ["deleted there", base + "\nte: Tennyson", "# mine\nma: Marcus\n\nke: Keats", "# mine\nma: Marcus\n\nke: Keats\nte: Tennyson"],
    ["deleted there, changed here", base.replace("Boethius", "Boëthius"), "# mine\nma: Marcus\n\nke: Keats", base.replace("Boethius", "Boëthius")],
    ["deleted here, left there", "# mine\nma: Marcus\n\nke: Keats", base + "\nte: Tennyson", "# mine\nma: Marcus\n\nke: Keats\nte: Tennyson"],
    ["changed there", base, base.replace("Boethius", "Boëthius"), base.replace("Boethius", "Boëthius")],
    ["changed on both sides", base.replace("Boethius", "Boece"), base.replace("Boethius", "Boëthius"), "# mine\nma: Marcus\nbo: Boëthius\nbo: Boece\n\nke: Keats"],
    ["the same change on both", base + "\nte: Tennyson", base + "\r\nte: Tennyson", base + "\nte: Tennyson"],
    ["all of it deleted there", base, "", ""],
  ];
  for (const [what, here, there, both] of cases) expect([what, combinedLines({ base, here, there }).trim()]).toEqual([what, both]);
});
