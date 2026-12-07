import { stepped } from "./pickKeys.ts";
import { titleScope, titlesUnder, titleMatches, type TitleRow, type TitleBox, type TitleScope } from "./titleBoxModel.ts";
import type { GotoWorld } from "./gotoRowModel.ts";
import type { Screen } from "./screen.svelte.ts";

export interface TitleBoxDeps { gt: Screen["goto"]; world(): GotoWorld; go(key: string): void }
export interface TitleBoxActs { rescope(): void; reread(): void; query(q: string): void; walk(dir: 1 | -1): void; hover(i: number): void; pick(i: number): void; enter(): void; drop(): void }
/* the titles are read when the first letter is typed, and again only when
   the dropdowns move the scope or the store has warmed (pin:
   titleBoxActs.test › the titles are read again once the store has warmed) */
function titleReader(world: () => GotoWorld): { at(scope: TitleScope | null): void; forget(): void; titles(): TitleRow[] } {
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
type Titles = () => TitleRow[];
function answered(box: TitleBox, q: string, titles: Titles): TitleBox {
  const rows = q.trim() ? titleMatches(titles(), q) : [];
  return { ...box, query: q, rows, active: rows.length ? 0 : -1 };
}
const requeried = (box: TitleBox | null, q: string, titles: Titles): TitleBox | null => (box ? answered(box, q, titles) : null);
const dropped = (box: TitleBox | null, titles: Titles): TitleBox | null => (box?.query ? answered(box, "", titles) : box);
const withActive = (box: TitleBox | null, active: number): TitleBox | null => (box ? { ...box, active } : null);
const walked = (box: TitleBox | null, dir: 1 | -1): TitleBox | null => (box ? withActive(box, stepped(box.active, dir, box.rows.length)) : null);
const keyAt = (box: TitleBox | null, i: number): string | null => box?.rows[i]?.key ?? null;
const activeKey = (box: TitleBox | null): string | null => (box ? keyAt(box, box.active) : null);
/* the query typed stays across a pick in the dropdowns, answered again
   under the new scope (pin: titleBoxActs.test › a book picked in the
   dropdowns narrows what is typed already) */
function rescoped(gt: Screen["goto"], world: GotoWorld, reader: ReturnType<typeof titleReader>): TitleBox | null {
  const scope = gt.open ? titleScope(world, gt.levels) : null;
  reader.at(scope);
  return scope ? answered({ label: scope.label, query: "", rows: [], active: -1 }, gt.title?.query ?? "", reader.titles) : null;
}
export function titleBoxActs(d: TitleBoxDeps): TitleBoxActs {
  const { gt, world, go } = d;
  const reader = titleReader(world);
  const set = (box: TitleBox | null): void => { gt.title = box; };
  const goKey = (key: string | null): void => { if (key) go(key); };
  return {
    rescope: () => set(rescoped(gt, world(), reader)),
    reread: () => { reader.forget(); set(rescoped(gt, world(), reader)); },
    query: (q) => set(requeried(gt.title, q, reader.titles)),
    walk: (dir) => set(walked(gt.title, dir)),
    hover: (i) => set(withActive(gt.title, i)),
    pick: (i) => goKey(keyAt(gt.title, i)),
    enter: () => goKey(activeKey(gt.title)),
    drop: () => set(dropped(gt.title, reader.titles)),
  };
}
