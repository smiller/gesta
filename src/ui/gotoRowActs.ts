import type { Session } from "../session.ts";
import type { EntryLayer } from "../store/entries.ts";
import type { Journal } from "../store/reference.ts";
import type { Screen } from "./screen.svelte.ts";
import { gotoLevels, gotoPick, unchosenLevels, searchedLevels, type Level } from "./gotoRowModel.ts";
import { wordBook } from "./searchModel.ts";
import { said } from "../model/alertText.ts";
import { entryHash, splitKey, todayKey } from "../store/keys.ts";
import { titleReader, boxFor, requeried, dropped, type Titles } from "./titleBoxActs.ts";
import { walked, hovered, activeRow, type ResultsList } from "./resultsListModel.ts";
import type { TitleBox, TitleRow } from "./titleBoxModel.ts";

export interface GotoRowDeps {
  gt: Screen["goto"];
  session: Pick<Session, "here" | "save" | "focusText" | "goto">;
  layer: Pick<EntryLayer, "cache">;
  journal: Journal;
  opened(): void;
  focusRow(): void;
  /* whether the focus is inside the row */
  held(): boolean;
}
export interface TitleKeys { query(q: string): void; walk(dir: 1 | -1): void; hover(i: number): void; pick(i: number): void; enter(): void; drop(): void }
export interface GotoRow { toggle(open: boolean): void; enter(): void; pick(level: number, value: string, ns?: string): void; reanswer(): void; title: TitleKeys }
const activeKey = (box: TitleBox | null): string | null => (box ? activeRow(box.list)?.key ?? null : null);
function titleKeys(gt: Screen["goto"], titles: Titles, go: (key: string | null) => void): TitleKeys {
  const set = (box: Screen["goto"]["title"]): void => { gt.title = box; };
  const onList = (f: (l: ResultsList<TitleRow>) => ResultsList<TitleRow>): void => set(gt.title && { ...gt.title, list: f(gt.title.list) });
  return {
    query: (q) => set(requeried(gt.title, q, titles)),
    walk: (dir) => onList((l) => walked(l, dir)),
    hover: (i) => onList((l) => hovered(l, i)),
    pick: (i) => go(gt.title?.list.rows[i]?.key ?? null),
    enter: () => go(activeKey(gt.title)),
    drop: () => set(dropped(gt.title, titles)),
  };
}
export function gotoRowActs(d: GotoRowDeps): GotoRow {
  const { gt, session, layer, journal, opened, focusRow, held } = d;
  /* THE GO TO ROW: built fresh on every open — the lazy fill that keeps
     the list walks off the navigation hot path — with the Title box
     focused where one stands, else the first select; emptied on close. A
     terminal pick closes the row BEFORE the hash write, since a pick of the
     open entry moves no hash (pin: gotoRowActs.test › a dropdown's last
     pick closes the row and then goes). */
  const gotoWorld = () => ({ keys: Object.keys(layer.cache), cache: layer.cache, journal });
  const reader = titleReader(gotoWorld);
  let gotoPicked = false;
  /* every change to the levels or the open state passes here, so the Title
     box answers the levels shown, what is typed kept across a pick (pin:
     gotoRowActs.test › a book picked in the dropdowns narrows what is typed
     already) */
  const show = (levels: Level[], fresh = false): void => {
    gt.levels = levels;
    if (fresh) reader.forget();
    gt.title = boxFor({ open: gt.open, levels, query: gt.title?.query ?? "", active: activeKey(gt.title) }, gotoWorld(), reader);
  };
  /* on the results page, the book searched in; under any other scope, nothing */
  const from = (): { date: string; tag: string | null } | null => {
    const h = session.here;
    if (h.kind === "entry") return h;
    const b = wordBook(h.page.scope);
    return b && { date: b.ns, tag: b.book };
  };
  const here = (): Level[] => {
    const h = session.here, at = from();
    if (!at) return unchosenLevels(gotoWorld());
    return h.kind === "entry" ? gotoLevels(gotoWorld(), at.date, at.tag) : searchedLevels(gotoWorld(), at.date, at.tag!);
  };
  const gotoRow = (open: boolean): void => {
    if (gt.open === open) return;
    gt.open = open;
    if (!open) { show([]); session.focusText(); return; }
    gotoPicked = false;
    opened();
    session.save.flush();
    show(here());
    setTimeout(() => focusRow(), 0);
  };
  const go = (hash: string): void => { gotoRow(false); session.goto(hash, said("alreadyHere")); };
  const pickGoto = (level: number, value: string, ns?: string): void => {
    const c = from() ?? { date: todayKey(), tag: null };
    gotoPicked = true;
    const out = gotoPick(gotoWorld(), { date: c.date, tag: c.tag }, gt.levels, { level: level, value: value, ns: ns });
    if (!out) return;
    if ("jump" in out) go(out.jump);
    else show(out.levels);
  };
  const reanswer = (): void => {
    if (!gt.open || gotoPicked) return;
    const holding = held();
    show(here(), true);
    if (holding) setTimeout(() => focusRow(), 0);
  };
  const enter = (): void => { if (gt.open) focusRow(); else gotoRow(true); };
  const title = titleKeys(gt, reader.titles, (key) => { if (key) go(entryHash(...splitKey(key))); });
  return { toggle: gotoRow, enter, pick: pickGoto, reanswer, title };
}
