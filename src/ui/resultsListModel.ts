import { stepped } from "./pickKeys.ts";
import type { ListShown } from "../published.ts";

export interface ResultsList<T> { rows: T[]; active: number; count: string; empty: string }
export const noList: ResultsList<never> = { rows: [], active: -1, count: "", empty: "" };

const counted = (n: number): string => n.toLocaleString("en-US") + (n === 1 ? " match" : " matches");
function countLine(rows: number, capped: number | null): string {
  if (capped !== null) return "Showing the first " + counted(capped) + " — narrow your search.";
  return rows ? counted(rows) : "";
}
export function listOf<T>(found: T[], o: { empty?: string; cap?: number; keep?: (row: T) => boolean } = {}): ResultsList<T> {
  const capped = o.cap !== undefined && found.length > o.cap ? o.cap : null;
  const rows = capped === null ? found : found.slice(0, capped);
  const kept = o.keep ? rows.findIndex(o.keep) : -1;
  return { rows, active: rows.length ? Math.max(kept, 0) : -1, count: countLine(rows.length, capped), empty: rows.length ? "" : (o.empty ?? "") };
}
export const walked = <T>(l: ResultsList<T>, dir: 1 | -1): ResultsList<T> => (l.rows.length ? { ...l, active: stepped(l.active, dir, l.rows.length) } : l);
export const hovered = <T>(l: ResultsList<T>, i: number): ResultsList<T> => ({ ...l, active: i });
export const activeRow = <T>(l: ResultsList<T>): T | null => l.rows[l.active] ?? null;
export const listShown = (l: ResultsList<unknown>): ListShown => ({ rows: l.rows.length, active: l.active, count: l.count, empty: l.empty });
/* the keys' walk reveals the active row; the pointer's does not, or a
   half-cut row scrolls out from under it (pin: resultsListModel.test ›
   reveals a row the keys made active) */
const revealed = (active: number, byPointer: boolean): number | null => (byPointer || active < 0 ? null : active);
/* the row to scroll into view, only when it is another row than the last:
   rows added after it, the close matches arriving, leave a reader's scroll
   (pin: resultsListModel.test › reveals the active row only when) */
export function activeReveal(): (rows: readonly unknown[], active: number, byPointer?: boolean) => number | null {
  let last: unknown = null;
  return (rows, active, byPointer = false) => {
    const was = last;
    last = rows[active];
    return rows[active] === was ? null : revealed(active, byPointer);
  };
}
