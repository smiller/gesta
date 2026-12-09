import { stepped } from "./pickKeys.ts";
import { titleScope, titlesUnder, titleMatches, type TitleRow, type TitleBox, type TitleScope } from "./titleBoxModel.ts";
import type { GotoWorld, Level } from "./gotoRowModel.ts";

export type Titles = () => TitleRow[];
export interface TitleReader { at(scope: TitleScope | null): void; forget(): void; titles: Titles }
/* the titles are read at the first letter typed, not when the scope is set,
   and held for that scope until forgotten (pin: gotoRowActs.test › the
   titles are read again once the store has warmed) */
export function titleReader(world: () => GotoWorld): TitleReader {
  let scope: TitleScope | null = null, held: { path: string; rows: TitleRow[] } | null = null;
  return {
    at: (s) => { scope = s; if (!s) held = null; },
    forget: () => { held = null; },
    titles: () => {
      if (!scope) return [];
      if (held?.path !== scope.path) held = { path: scope.path, rows: titlesUnder(world(), scope) };
      return held.rows;
    },
  };
}
function answered(box: TitleBox, q: string, titles: Titles, keep: string | null = null): TitleBox {
  const rows = q.trim() ? titleMatches(titles(), q) : [];
  const kept = rows.findIndex((r) => r.key === keep);
  return { ...box, query: q, rows, active: rows.length ? Math.max(kept, 0) : -1 };
}
export const requeried = (box: TitleBox | null, q: string, titles: Titles): TitleBox | null => (box ? answered(box, q, titles) : null);
export const dropped = (box: TitleBox | null, titles: Titles): TitleBox | null => (box?.query ? answered(box, "", titles) : box);
export const withActive = (box: TitleBox | null, active: number): TitleBox | null => (box ? { ...box, active } : null);
export const walked = (box: TitleBox | null, dir: 1 | -1): TitleBox | null => (box ? withActive(box, stepped(box.active, dir, box.rows.length)) : null);
export const keyAt = (box: TitleBox | null, i: number): string | null => box?.rows[i]?.key ?? null;
export const activeKey = (box: TitleBox | null): string | null => (box ? keyAt(box, box.active) : null);
export function boxFor(row: { open: boolean; levels: Level[]; query: string; active: string | null }, world: GotoWorld, reader: TitleReader): TitleBox | null {
  const scope = row.open ? titleScope(world, row.levels) : null;
  reader.at(scope);
  return scope ? answered({ label: scope.label, query: "", rows: [], active: -1 }, row.query, reader.titles, row.active) : null;
}
