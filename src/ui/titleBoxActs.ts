import { titleScope, titlesUnder, titleMatches, noTitle, type TitleRow, type TitleBox, type TitleScope } from "./titleBoxModel.ts";
import { listOf, noList } from "./resultsListModel.ts";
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
  return { ...box, query: q, list: listOf(rows, { empty: noTitle(box.label, q), keep: (r) => r.key === keep }) };
}
export const requeried = (box: TitleBox | null, q: string, titles: Titles): TitleBox | null => (box ? answered(box, q, titles) : null);
export const dropped = (box: TitleBox | null, titles: Titles): TitleBox | null => (box?.query ? answered(box, "", titles) : box);
export function boxFor(row: { open: boolean; levels: Level[]; query: string; active: string | null }, world: GotoWorld, reader: TitleReader): TitleBox | null {
  const scope = row.open ? titleScope(world, row.levels) : null;
  reader.at(scope);
  return scope ? answered({ label: scope.label, query: "", list: noList }, row.query, reader.titles, row.active) : null;
}
