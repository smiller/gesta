import type { SearchIndex } from "./searchIndex.ts";
import type { IndexKeeper } from "./indexStore.ts";

export interface BuildReports { step(done: number, total: number): void; built(total: number): void; failed(err: unknown): void }
export interface Schedule { now(): number; idle(run: () => void): void; soon(run: () => void): void }
export interface IndexBuild {
  readonly complete: boolean;
  rows: SearchIndex["rows"];
  build(then?: () => void): void;
  listen(reports: BuildReports): void;
}
export const pageSchedule: Schedule = {
  now: () => performance.now(),
  idle: (run) => { if (window.requestIdleCallback) window.requestIdleCallback(run); else setTimeout(run, 50); },
  soon: (run) => { setTimeout(run, 0); },
};
/* built in steps that yield: the whole library parses in 4.4 s under node.
   With a caller waiting the steps are longer, still short enough for the
   page to repaint between them (pin: indexBuild.test › a build nobody
   waits on takes short steps) */
const CHUNK_MS = 12, WAITED_MS = 50;
export function indexBuild(d: { index: SearchIndex; keeper: IndexKeeper; schedule: Schedule; onHidden(cb: () => void): void }): IndexBuild {
  const { index, keeper, schedule } = d, waiting = new Set<() => void>();
  let reports: BuildReports = { step() {}, built() {}, failed() {} }, building = false, knownRead: Promise<void> | null = null;
  const answer = (): void => { const w = [...waiting]; waiting.clear(); for (const f of w) f(); };
  const keep = (): void => {
    const made = index.made(), stale = index.stale();
    if (!made.length && !stale.length) return;
    keeper.save(made).then(() => keeper.drop(stale)).catch((err: unknown) => console.error("the search index could not be kept", err));
  };
  d.onHidden(() => { if (index.complete) keep(); });
  const failed = (err: unknown): void => {
    building = false;
    waiting.clear();
    console.error("the search index could not be built", err);
    reports.failed(err);
  };
  const built = (total: number): void => { building = false; reports.built(total); keep(); answer(); };
  const step = (): { done: number; total: number } | null => {
    try { return index.step(schedule.now() + (waiting.size ? WAITED_MS : CHUNK_MS)); }
    catch (err) { failed(err); return null; }
  };
  const run = (): void => {
    const s = step();
    if (!s) return;
    reports.step(s.done, s.total);
    if (index.complete) built(s.total);
    else if (waiting.size) schedule.soon(run);
    else schedule.idle(run);
  };
  const known = (): Promise<void> => knownRead ??= keeper.load().then((k) => index.know(k)).catch((err: unknown) => console.error("the kept search index could not be read", err));
  return {
    get complete() { return index.complete; },
    rows: () => index.rows(),
    listen: (r) => { reports = r; },
    build(then) {
      if (then) waiting.add(then);
      if (index.complete) { answer(); return; }
      if (building) return;
      building = true;
      known().then(run);
    },
  };
}
