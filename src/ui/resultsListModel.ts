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
