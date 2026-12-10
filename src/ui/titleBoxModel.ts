import { entryKey, NS_BOOK } from "../store/keys.ts";
import { readingOrderUnder } from "../store/readingOrder.ts";
import { everyWordLeads } from "./wordLeads.ts";
import type { GotoWorld, Level } from "./gotoRowModel.ts";
import type { TitleBoxShown } from "../published.ts";
import { listShown, type ResultsList } from "./resultsListModel.ts";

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
  const root = entryKey(scope.ns, scope.path), bears = bearing(w), text = (k: string): string => w.cache[k] || "";
  const keys = w.keys.filter((k) => k.startsWith(root + "/"));
  const titleOf = (k: string): string => w.journal.heading(k) || leafOf(k);
  const between = (k: string): string[] => { const parts = k.slice(root.length + 1).split("/").slice(0, -1); return parts.map((_, n) => titleOf(root + "/" + parts.slice(0, n + 1).join("/"))); };
  return readingOrderUnder(keys, text, root).filter(bears).map((key) => ({ key, title: titleOf(key), where: between(key).join(" › ") }));
}
export function titleMatches(rows: TitleRow[], query: string): TitleRow[] {
  const leads = everyWordLeads(query);
  return leads ? rows.filter((r) => leads(r.title)) : [];
}
export interface TitleBox { label: string; query: string; list: ResultsList<TitleRow> }
export const noTitle = (label: string, query: string): string => (query.trim() ? "No title under " + label + " matches “" + query.trim() + "”." : "");
/* the first twenty titles only: a letter under a thousand-title author
   would rewrite the root's attribute at every keystroke */
const PUBLISHED_TITLES = 20;
export const titleBoxShown = (box: TitleBox | null): TitleBoxShown | null =>
  box ? { under: box.label, query: box.query, titles: box.list.rows.slice(0, PUBLISHED_TITLES).map((r) => r.title), ...listShown(box.list) } : null;
