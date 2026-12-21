import type { IndexRow } from "./search.ts";
import type { Schedule } from "./indexBuild.ts";
import { nearIndex, type NearPages } from "./nearIndex.ts";

export interface NearBuild {
  /* built in the page's idle time */
  start(): void;
  /* built in steps one after another while an answer waits */
  whenBuilt(then: () => void): void;
  readonly complete: boolean;
  pages(rows: readonly IndexRow[]): NearPages;
}
/* one step size, waited on or not: 50 ms steps while an answer waited held
   a new query's exact answer back from about 200 ms to 465 ms; 12 ms ones
   cost the first close answer after launch about 2 s more of its 9.5 */
const STEP_MS = 12;
export function nearBuild(rows: () => readonly IndexRow[], schedule: Schedule, now: () => number = () => performance.now()): NearBuild {
  const near = nearIndex(now), waiting: (() => void)[] = [];
  let running = false, from: readonly IndexRow[] | null = null;
  const answer = (): void => { for (const then of waiting.splice(0)) then(); };
  const run = (): void => {
    from ??= rows();
    if (near.step(from, schedule.now() + STEP_MS)) { running = false; from = null; answer(); return; }
    if (waiting.length) schedule.soon(run); else schedule.idle(run);
  };
  const go = (next: (run: () => void) => void): void => { if (running || near.complete) return; running = true; next(run); };
  return {
    start: () => go(schedule.idle),
    whenBuilt(then) {
      if (near.complete) { then(); return; }
      waiting.push(then);
      go(schedule.soon);
    },
    get complete() { return near.complete; },
    pages: (r) => near.pages(r),
  };
}
