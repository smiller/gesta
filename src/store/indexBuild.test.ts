import { test, expect, vi } from "vitest";
import { indexBuild, type BuildReports } from "./indexBuild.ts";
import { searchIndex, fingerprint } from "./searchIndex.ts";
import { memIndexKeeper, type IndexKeeper } from "./indexStore.ts";

const settle = async (): Promise<void> => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
const poems = (n: number): Record<string, string> => Object.fromEntries(Array.from({ length: n }, (_, i) => ["commonplace/P" + String(i + 1).padStart(2, "0"), "poem " + (i + 1)]));

function rig(o: { cache?: Record<string, string>; keeper?: IndexKeeper; failsAt?: number } = {}) {
  const cache = o.cache ?? poems(3), keeper = o.keeper ?? memIndexKeeper(), flattened: string[] = [], steps: number[] = [];
  let clock = 0, stepped = 0, hide: () => void = () => {};
  const queue: (() => void)[] = [];
  const index = searchIndex(cache, (md) => { clock += 10; flattened.push(md); return md.toUpperCase(); }, () => clock);
  const step = index.step.bind(index);
  index.step = (deadline) => { if (++stepped === o.failsAt) throw new Error("the order could not be read"); return step(deadline); };
  const build = indexBuild({ index, keeper, schedule: { now: () => clock, idle: (run) => queue.push(run), soon: (run) => queue.push(run) }, onHidden: (cb) => { hide = cb; } });
  const reports: BuildReports = { step: (done) => steps.push(done), built: vi.fn(), failed: vi.fn() };
  build.listen(reports);
  const run = async (): Promise<void> => { await settle(); while (queue.length) { queue.shift()!(); await settle(); } };
  return { cache, keeper, flattened, steps, build, reports, run, hide: () => hide() };
}

test("two asks share one build, and each is answered once when it is done", async () => {
  const { build, reports, run } = rig();
  const a = vi.fn(), b = vi.fn();
  build.build(a);
  build.build(b);
  expect(a).not.toHaveBeenCalled();
  await run();
  expect([a, b].map((f) => f.mock.calls.length)).toEqual([1, 1]);
  expect(reports.built).toHaveBeenCalledExactlyOnceWith(3);
  expect(build.complete).toBe(true);
});

test("a build nobody waits on takes short steps; a search waiting on it, longer ones", async () => {
  const idle = rig({ cache: poems(12) }), waited = rig({ cache: poems(12) });
  idle.build.build();
  await idle.run();
  waited.build.build(() => {});
  await waited.run();
  expect([idle.steps, waited.steps]).toEqual([[2, 4, 6, 8, 10, 12], [5, 10, 12]]);
});

test("a text kept from an earlier launch is known before the first step, so it is not parsed again", async () => {
  const keeper = memIndexKeeper();
  await keeper.save([{ k: "commonplace/P02", sig: fingerprint("poem 2"), text: "POEM 2" }]);
  const { build, flattened, run } = rig({ keeper });
  build.build();
  await run();
  expect(flattened).toEqual(["poem 1", "poem 3"]);
});

test("kept texts that cannot be read leave the build to parse everything", async () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  const { build, flattened, run } = rig({ keeper: { ...memIndexKeeper(), load: () => Promise.reject(new Error("no store")) } });
  build.build();
  await run();
  expect([flattened.length, build.complete, quiet.mock.calls.length]).toEqual([3, true, 1]);
  quiet.mockRestore();
});

test("the texts parsed are kept at the finish, an entry gone since an earlier launch dropped; as the window hides, those parsed since; a window hidden mid-build keeps nothing", async () => {
  const keeper = memIndexKeeper();
  await keeper.save([{ k: "commonplace/Gone", sig: "", text: "" }]);
  const { build, cache, run, hide } = rig({ keeper }), kept = async () => Object.keys(await keeper.load()).sort();
  build.build();
  await settle();
  hide();
  await settle();
  expect(await kept()).toEqual(["commonplace/Gone"]);
  await run();
  expect(await kept()).toEqual(["commonplace/P01", "commonplace/P02", "commonplace/P03"]);
  cache["commonplace/P01"] = "poem 1, edited";
  build.rows();
  hide();
  await settle();
  expect((await keeper.load())["commonplace/P01"].text).toBe("POEM 1, EDITED");
});

test("a step that throws ends the build and reports it, answering nobody; the next ask builds again", async () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  const { build, reports, run } = rig({ failsAt: 1 });
  const first = vi.fn(), second = vi.fn();
  build.build(first);
  await run();
  expect(reports.failed).toHaveBeenCalledExactlyOnceWith(new Error("the order could not be read"));
  expect([first.mock.calls.length, build.complete]).toEqual([0, false]);
  build.build(second);
  await run();
  expect([first.mock.calls.length, second.mock.calls.length, build.complete]).toEqual([0, 1, true]);
  quiet.mockRestore();
});
