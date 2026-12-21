import type { SearchState, SearchRow } from "./screen.svelte.ts";
import { scopeAtWord, CLOSE_NOTE } from "./searchModel.ts";

export interface Placed { r: SearchRow; i: number }
export interface PageLines { heading: string; said: string; exactEmpty: string | null; close: { note: string; empty: string | null } | null }
export function placedRows(rows: SearchRow[]): { exact: Placed[]; close: Placed[] } {
  const placed = rows.map((r, i) => ({ r, i }));
  return { exact: placed.filter((x) => !x.r.close), close: placed.filter((x) => x.r.close) };
}
const closeEmpty = (state: SearchState["close"], found: number): string | null => (state === "pending" ? "Still to come…" : found ? null : "None.");
export function pageLines(search: SearchState, found: { exact: number; close: number }): PageLines {
  const scope = search.options[scopeAtWord(search.options, search.scope)]?.label ?? "Everything";
  return {
    heading: "“" + (search.answered ?? search.query.trim()) + "”",
    said: ["Search in " + scope, search.list.count].filter(Boolean).join(" · "),
    exactEmpty: search.list.empty || (found.exact ? null : "None."),
    close: search.close === "unasked" ? null : { note: CLOSE_NOTE, empty: closeEmpty(search.close, found.close) },
  };
}
