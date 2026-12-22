import { test, expect } from "vitest";
import { helpProblem, subjectProblem } from "./commitSubject.ts";

test("a commit subject is a Conventional Commits line of 72 characters at most", () => {
  expect(subjectProblem("fix(store): a save whose write did not land is made again\n\nbody")).toBeNull();
  expect(subjectProblem("feat(tools): a \"closed\" column, when an item and all it spawned had ended")).toBe("the subject is 73 characters, 72 at most");
  expect(subjectProblem("made some changes")).toBe("the subject is not type(scope)!: summary, the type one of build, chore, ci, docs, feat, fix, perf, refactor, revert, style or test");
  expect(subjectProblem("refactor!: a breaking change")).toBeNull();
});

test("git's own messages and the editor's comment lines are left alone", () => {
  expect(subjectProblem("# Please enter the commit message\nfix: a thing\n")).toBeNull();
  expect(subjectProblem("Merge branch 'main' of somewhere")).toBeNull();
  expect(subjectProblem("fixup! fix: a thing")).toBeNull();
});

const REFUSED = "it changes what the app does, so it changes src/ui/help.html too, or says why not on a line of its own: Help: <why>";
test("a feat, a fix or a revert of the app's code changes the help or says in words why it need not", () => {
  for (const subject of ["feat(ui): a thing", "fix: a thing", "revert(ui)!: a thing"]) expect(helpProblem(subject + "\n\nbody", ["src/ui/menu.ts"])).toBe(REFUSED);
  expect(helpProblem("feat: a thing", ["src/ui/menu.ts", "src/ui/help.html"])).toBeNull();
  expect(helpProblem("fix: a thing\n\nHelp: it already says so.\n", ["src/ui/menu.ts"])).toBeNull();
  expect(helpProblem("fix: a thing\n\nHelp: none\n", ["src/ui/menu.ts"])).toBe(REFUSED);
  expect(helpProblem("fix: a thing\n\n# Help: a comment of git's\n", ["src/ui/menu.ts"])).toBe(REFUSED);
});
test("any other type, a commit of tests or tools alone, and git's own messages need say nothing of the help", () => {
  expect(helpProblem("refactor: a thing", ["src/ui/menu.ts"])).toBeNull();
  expect(helpProblem("fix: a thing", ["src/ui/menu.test.ts", "tools/corpus.ts", "docs/LAYOUT.md"])).toBeNull();
  expect(helpProblem("fixup! fix: a thing", ["src/ui/menu.ts"])).toBeNull();
});
