import { test, expect } from "vitest";
import { changedFiles, inScope, refusals, scoreOf, lower, unseen, namedLines, findingLines, cacheKey } from "./codeHealth.ts";

test("inScope: a TypeScript file under src/, its tests included, and a TypeScript or module script under tools/ or one-offs/; not a component, a declaration, a tool's output or another directory", () => {
  expect(["src/a.ts", "src/x/b.test.ts", "src/ui/alertLedger.svelte.ts", "tools/a.ts", "tools/a.test.ts", "tools/helium-steps.mjs", "tools/adapters/successor.mjs", "one-offs/a.ts", "one-offs/a.test.ts"].every(inScope)).toBe(true);
  expect(["src/ui/Search.svelte", "src/env.d.ts", "index.html", "src/a.tsx", "src/a.mjs", "tools/hooks-test.sh", "tools/out/x.ts", "tools/out/y.mjs", "one-offs/out/x.ts", "one-offs/r.py", "hooks/a.ts", "docs/a.ts"].some(inScope)).toBe(false);
});

test("changedFiles: a modified, a new or an untracked file is measured against HEAD's copy of the same name, a renamed one against its old name, a deleted one not at all", () => {
  const status = "M\tsrc/a.ts\nA\tsrc/new.ts\nD\tsrc/gone.ts\nR096\tsrc/old.ts\tsrc/moved.ts\nM\tdocs/t.ts\nC100\tsrc/c.ts\tsrc/copy.ts\n";
  expect(changedFiles(status, ["src/untracked.test.ts", "src/Card.svelte"])).toEqual([
    { path: "src/a.ts", was: "src/a.ts" },
    { path: "src/new.ts", was: null },
    { path: "src/moved.ts", was: "src/old.ts" },
    { path: "src/copy.ts", was: null },
    { path: "src/untracked.test.ts", was: null },
  ]);
});

test("refusals: a score below HEAD's is refused, and so is a new file below 10 or one holding a function the CLI did not name; an equal or higher score passes", () => {
  const rows = [
    { path: "src/same.ts", before: 7.5, after: 7.5, findings: [], unseen: [] },
    { path: "src/up.ts", before: 7.5, after: 8.1, findings: [], unseen: [] },
    { path: "src/down.ts", before: 10, after: 9.68, findings: ["Complex Method · f · cc = 9"], unseen: [] },
    { path: "src/newGood.ts", before: null, after: 10, findings: [], unseen: [] },
    { path: "src/newBad.ts", before: null, after: 9.5, findings: ["Bumpy Road Ahead · g · bumps = 2"], unseen: [] },
    { path: "src/hidden.ts", before: 10, after: 10, findings: [], unseen: [{ start: 4, end: 9 }] },
  ];
  expect(refusals(rows).map((r) => r.path)).toEqual(["src/down.ts", "src/newBad.ts", "src/hidden.ts"]);
});

test("scoreOf: the CLI's score, and no scorable code reads as 10", () => {
  expect(scoreOf({ score: 8.09 })).toBe(8.09);
  expect(scoreOf({ score: null })).toBe(10);
  expect(scoreOf({})).toBe(10);
});

test("unseen: a function neither the CLI's own nor inside one it named, nor holding one it named", () => {
  const review = { review: [{ category: "Large Method", functions: [{ title: "a", "start-line": 1, "end-line": 9 }, { title: "f.b", "start-line": 21, "end-line": 24 }] }, { category: "Primitive Obsession" }] };
  expect(namedLines(review)).toEqual([{ start: 1, end: 9 }, { start: 21, end: 24 }]);
  expect(unseen([{ start: 1, end: 9 }, { start: 3, end: 5 }, { start: 20, end: 30 }, { start: 40, end: 44 }], namedLines(review))).toEqual([{ start: 40, end: 44 }]);
});

test("lower: of two readings of one file the lower score stands, with its own findings", () => {
  const seen = { score: 10, findings: [] }, bare = { score: 8.75, findings: ["Complex Method · f · cc = 19"] };
  expect(lower(seen, bare)).toBe(bare);
  expect(lower(bare, seen)).toBe(bare);
});

test("findingLines: one line per smell per function, the file-wide smells without a function", () => {
  const review = [
    { category: "Complex Method", functions: [{ title: "fenceBody", details: "cc = 16", "start-line": 131 }, { title: "opensFence", details: "cc = 9", "start-line": 103 }] },
    { category: "Primitive Obsession" },
  ];
  expect(findingLines(review)).toEqual([
    "Complex Method · fenceBody (line 131) · cc = 16",
    "Complex Method · opensFence (line 103) · cc = 9",
    "Primitive Obsession",
  ]);
});

test("cacheKey: changes with the text, the path, the rules and the CLI's version", () => {
  const base = cacheKey("text", "src/a.ts", "rules", "cs 1.0.58");
  expect(new Set([base, cacheKey("text2", "src/a.ts", "rules", "cs 1.0.58"), cacheKey("text", "src/b.ts", "rules", "cs 1.0.58"),
    cacheKey("text", "src/a.ts", "rules2", "cs 1.0.58"), cacheKey("text", "src/a.ts", "rules", "cs 1.0.59")]).size).toBe(5);
  expect(cacheKey("text", "src/a.ts", "rules", "cs 1.0.58")).toBe(base);
});
