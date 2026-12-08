import { entryKey, NS_BOOK } from "../store/keys.ts";
import { subEntryOrder, subEntryDisplayList, type OrderMemo } from "../store/contents.ts";
import { everyWordLeads } from "./wordLeads.ts";
import type { GotoWorld, Level } from "./gotoRowModel.ts";
import type { TitleBoxShown } from "../published.ts";

/* an author with this many titles under it or fewer shows them all on a
   screen, and gets no box (pin: titleBoxModel.test › is none for an author
   of a screenful or fewer) */
export const TITLES_ON_A_SCREEN = 20;
export interface TitleScope { ns: string; path: string; label: string }
export interface TitleRow { key: string; title: string; where: string }

const bearing = (w: GotoWorld) => (k: string): boolean => !!(w.cache[k] || "").trim();
function titleCount(w: GotoWorld, rootKey: string): number {
  const pre = rootKey + "/", bears = bearing(w);
  return w.keys.filter((k) => k.startsWith(pre) && bears(k)).length;
}
const leafOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1);
/* the deepest page the row's dropdowns stand on is the last level's
   parent, on a book page and after a pick alike (pin: titleBoxModel.test ›
   narrows to the deepest page) */
export function titleScope(w: GotoWorld, levels: Level[]): TitleScope | null {
  const dest = levels[0];
  if (!dest?.value || dest.valueNs !== NS_BOOK.key) return null;
  if (titleCount(w, entryKey(NS_BOOK.key, dest.value)) <= TITLES_ON_A_SCREEN) return null;
  const path = levels[levels.length - 1].path ?? dest.value;
  const key = entryKey(NS_BOOK.key, path);
  return { ns: NS_BOOK.key, path, label: w.journal.heading(key) || leafOf(path) };
}
export function titlesUnder(w: GotoWorld, scope: { ns: string; path: string }): TitleRow[] {
  const out: TitleRow[] = [], memo: OrderMemo = new Map(), bears = bearing(w);
  const root = entryKey(scope.ns, scope.path);
  /* only the keys under the scope are walked: every page's children read
     from the whole store took 120 ms under Cicero's 1,236 titles, 26 ms
     from these */
  const keys = w.keys.filter((k) => k.startsWith(root + "/"));
  const walk = (parentKey: string, where: string[]): void => {
    const order = subEntryOrder({ keys, bearing: bears }, parentKey, w.cache[parentKey] || "", memo);
    for (const sub of subEntryDisplayList(order, parentKey, bears, null)) {
      const key = entryKey(parentKey, sub), title = w.journal.heading(key) || sub;
      if (bears(key)) out.push({ key, title, where: where.join(" › ") });
      walk(key, [...where, title]);
    }
  };
  walk(root, []);
  return out;
}
export function titleMatches(rows: TitleRow[], query: string): TitleRow[] {
  const leads = everyWordLeads(query);
  return leads ? rows.filter((r) => leads(r.title)) : [];
}
export interface TitleBox { label: string; query: string; rows: TitleRow[]; active: number }
export const noTitle = (box: TitleBox): string => (box.query.trim() && !box.rows.length ? "No title under " + box.label + " matches “" + box.query.trim() + "”." : "");
/* the first twenty titles only: a letter under a thousand-title author
   would rewrite the root's attribute at every keystroke */
const PUBLISHED_TITLES = 20;
export const titleBoxShown = (box: TitleBox | null): TitleBoxShown | null =>
  box ? { under: box.label, query: box.query, rows: box.rows.length, titles: box.rows.slice(0, PUBLISHED_TITLES).map((r) => r.title), active: box.active, none: noTitle(box) } : null;
