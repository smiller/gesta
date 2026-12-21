import { test, expect, vi, beforeEach } from "vitest";
import { answerHandoff, type Wire, type Handed } from "./answerHandoff.ts";

beforeEach(() => {
  vi.useFakeTimers();
  return () => { vi.useRealTimers(); };
});
function wires(n: number, delay = 0): Wire[] {
  const heard: ((m: unknown) => void)[][] = Array.from({ length: n }, () => []);
  return heard.map((mine, i) => ({
    post: (m: unknown) => heard.forEach((fns, j) => { if (j !== i) setTimeout(() => fns.forEach((f) => f(structuredClone(m))), delay); }),
    listen: (f: (m: unknown) => void) => { mine.push(f); },
  }));
}
const answer: Handed = { q: "Harriet", scope: "bookshelf/Sayers, Dorothy L", options: [], list: { rows: [], active: -1, count: "", empty: "No matches." }, close: "unasked" };

test("a new tab asking for a page's answer is handed it by the tab that holds that answer, and by no other", async () => {
  const [opener, other, tab] = wires(3);
  answerHandoff(opener, (q, scope) => (q === answer.q && scope === answer.scope ? answer : null));
  answerHandoff(other, () => null);
  const got: Handed[] = [];
  answerHandoff(tab, () => null).ask({ q: "Harriet", scope: "bookshelf/Sayers, Dorothy L" }, (h) => got.push(h));
  await vi.advanceTimersByTimeAsync(1);
  expect(got).toEqual([answer]);
});

test("no answer held anywhere hands nothing", async () => {
  const [opener, tab] = wires(2);
  answerHandoff(opener, () => null);
  const got: Handed[] = [];
  answerHandoff(tab, () => null).ask({ q: "Harriet", scope: "everything" }, (h) => got.push(h));
  await vi.advanceTimersByTimeAsync(2000);
  expect(got).toEqual([]);
});

test("an answer arriving after the wait is dropped, the tab having answered for itself", async () => {
  const [opener, tab] = wires(2, 300);
  answerHandoff(opener, () => answer);
  const got: Handed[] = [];
  answerHandoff(tab, () => null).ask({ q: "Harriet", scope: "bookshelf/Sayers, Dorothy L" }, (h) => got.push(h));
  await vi.advanceTimersByTimeAsync(2000);
  expect(got).toEqual([]);
});

test("a newer ask replaces the older: only its answer is taken", async () => {
  const [opener, tab] = wires(2);
  answerHandoff(opener, () => answer);
  const got: string[] = [];
  const asker = answerHandoff(tab, () => null);
  asker.ask({ q: "Harriet", scope: "bookshelf/Sayers, Dorothy L" }, () => got.push("first"));
  asker.ask({ q: "Harriet", scope: "bookshelf/Sayers, Dorothy L" }, () => got.push("second"));
  await vi.advanceTimersByTimeAsync(1);
  expect(got).toEqual(["second"]);
});
