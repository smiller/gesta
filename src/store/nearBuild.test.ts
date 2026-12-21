import { test, expect, vi } from "vitest";
import { nearBuild } from "./nearBuild.ts";
import { searchFold, type IndexRow } from "./search.ts";
import { skeleton } from "./closeWords.ts";

const rows: IndexRow[] = Array.from({ length: 30 }, (_, i) => ({ date: "commonplace", tag: "P" + i, text: "page " + i + " words", lower: searchFold("page " + i + " words") }));
function rig() {
  let clock = 0;
  const idle: (() => void)[] = [], soon: (() => void)[] = [];
  const build = nearBuild(() => rows, { now: () => clock, idle: (run) => idle.push(run), soon: (run) => soon.push(run) }, () => (clock += 1));
  const drain = (q: (() => void)[]) => { let n = 0; while (q.length) { q.shift()!(); n++; } return n; };
  return { build, idle, soon, drain };
}

test("started, it builds in idle steps; started again, once", () => {
  const { build, idle, soon, drain } = rig();
  build.start();
  build.start();
  expect(idle.length).toBe(1);
  const steps = drain(idle);
  expect([build.complete, steps > 1, soon.length]).toEqual([true, true, 0]);
});

test("an answer waited for hurries the build in steps one after another, each no longer than an idle one, and is given once it is built, or at once if it is", () => {
  const idled = rig();
  idled.build.start();
  const idleSteps = idled.drain(idled.idle);
  const { build, idle, soon, drain } = rig();
  const then = vi.fn();
  build.whenBuilt(then);
  expect([then.mock.calls.length, soon.length, idle.length]).toEqual([0, 1, 0]);
  const steps = drain(soon);
  expect([then.mock.calls.length, build.complete]).toEqual([1, true]);
  expect(steps).toBe(idleSteps);
  build.whenBuilt(then);
  expect(then.mock.calls.length).toBe(2);
  expect(build.pages(rows).df(skeleton("page"))).toBe(30);
});
