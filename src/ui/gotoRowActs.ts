import type { Session } from "../session.ts";
import type { EntryLayer } from "../store/entries.ts";
import type { Journal } from "../store/reference.ts";
import type { Screen } from "./screen.svelte.ts";
import { gotoLevels, gotoPick, type Level } from "./gotoRowModel.ts";
import { said } from "../model/alertText.ts";
import { entryHash, splitKey } from "../store/keys.ts";
import { titleReader, boxFor, requeried, dropped, withActive, walked, keyAt, activeKey, type Titles } from "./titleBoxActs.ts";

export interface GotoRowDeps {
  gt: Screen["goto"];
  session: Pick<Session, "current" | "save" | "focusText" | "goto">;
  layer: Pick<EntryLayer, "cache">;
  journal: Journal;
  opened(): void;
  focusRow(): void;
  /* whether the focus is inside the row */
  held(): boolean;
}
export interface TitleKeys { query(q: string): void; walk(dir: 1 | -1): void; hover(i: number): void; pick(i: number): void; enter(): void; drop(): void }
export interface GotoRow { toggle(open: boolean): void; enter(): void; pick(level: number, value: string, ns?: string): void; reanswer(): void; title: TitleKeys }
function titleKeys(gt: Screen["goto"], titles: Titles, go: (key: string | null) => void): TitleKeys {
  const set = (box: Screen["goto"]["title"]): void => { gt.title = box; };
  return {
    query: (q) => set(requeried(gt.title, q, titles)),
    walk: (dir) => set(walked(gt.title, dir)),
    hover: (i) => set(withActive(gt.title, i)),
    pick: (i) => go(keyAt(gt.title, i)),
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
  const here = (): Level[] => gotoLevels(gotoWorld(), session.current.date, session.current.tag);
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
    const c = session.current;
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
