import { test, expect } from "vitest";
import { combinedLines } from "./mergeLines.ts";

test("combinedLines: what each side changed since the base stands, a line changed on both sides standing twice", () => {
  const base = "# mine\nma: Marcus\nbo: Boethius\n\nke: Keats";
  const cases: [string, string, string, string, string?][] = [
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
    ["reordered there", "md: markdown\nme: Sean", "me: Sean\nmd: markdown", "me: Sean\nmd: markdown", "md: markdown\nme: Sean"],
    ["reordered there, added to here", "md: markdown\nme: Sean\nte: Tennyson", "me: Sean\nmd: markdown", "me: Sean\nmd: markdown\nte: Tennyson", "md: markdown\nme: Sean"],
    ["a line repeated there", "# ---\na: 1\nc: 3", "# ---\na: 1\n# ---\nb: 2", "# ---\na: 1\n# ---\nb: 2\nc: 3", "# ---\na: 1"],
    ["one of two alike deleted there", "# ---\na: 1\n# ---\nb: 2\nc: 3", "# ---\na: 1\nb: 2", "# ---\na: 1\nb: 2\nc: 3", "# ---\na: 1\n# ---\nb: 2"],
    ["deleted here, added after there", "a: 1", "a: 1\nb: 2\nc: 3", "a: 1\nc: 3", "a: 1\nb: 2"],
  ];
  for (const [what, here, there, both, from = base] of cases) expect([what, combinedLines({ base: from, here, there }).trim()]).toEqual([what, both]);
});
