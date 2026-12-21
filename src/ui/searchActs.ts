import type { Session } from "../session.ts";
import type { SearchPage } from "../store/nav.ts";
import { listOf, noList, walked, hovered } from "./resultsListModel.ts";
import { shelvesText } from "./rootListing.ts";
import type { EntryLayer } from "../store/entries.ts";
import type { Journal } from "../store/reference.ts";
import type { Screen } from "./screen.svelte.ts";
import type { Alerts, Progress } from "./alertLedger.svelte.ts";
import type { IndexBuild } from "../store/indexBuild.ts";
import { searchEntries, SCOPE_EVERYTHING, type IndexRow, type Scope } from "../store/search.ts";
import { closeAsked } from "../store/closeMatch.ts";
import { closeResults } from "../store/closeResults.ts";
import type { NearBuild } from "../store/nearBuild.ts";
import type { SearchRow as Row } from "./screen.svelte.ts";
import { failWhy, errText } from "../store/files.ts";
import { said } from "../model/alertText.ts";
import { scopeOptions, defaultScope, resultLabel, widened, scopeWord, scopeOfWord, chosenScope, searchHome, pageHref, rowHref, searchList } from "./searchModel.ts";
import { todayKey } from "../store/keys.ts";
import { loadState } from "./journalLoad.ts";
import type { Handed } from "./answerHandoff.ts";

export interface SearchDeps {
  sr: Screen["search"];
  session: Pick<Session, "here" | "save" | "focusText" | "jump" | "goto" | "repage">;
  layer: Pick<EntryLayer, "cache" | "warmed" | "storeReadFailed">;
  journal: Journal;
  alerts: Pick<Alerts, "progress" | "state">;
  index: IndexBuild;
  near: NearBuild;
  opened(): void;
  focusRow(): void;
  openTab(href: string): void;
  handoff: { ask(page: SearchPage, got: (h: Handed) => void): void };
}
export interface SearchRow {
  toggle(open: boolean): void;
  /* ⌃⌘K: opens the row on the entry's own scope, then widens it, then
     closes it on Everything, by the scope as it stands */
  press(): void;
  query(q: string): void; scope(at: number): void; walk(dir: 1 | -1): void; hover(i: number): void; pick(i: number): void;
  /* `newTab`, ⌘ or ⌃⌘ held: on the page the row opens in a new tab; the results list follows it either way */
  enter(newTab?: boolean): void;
  reanswer(): void;
  openPage(newTab: boolean): void;
  arrived(): void;
  left(): void;
  /* the answer drawn for this query and scope, settled, to hand to a tab still loading */
  handOver(q: string, scope: string): Handed | null;
}
export function searchActs(d: SearchDeps): SearchRow {
  const { sr, session, layer, journal, alerts, index, near, opened, focusRow, openTab, handoff } = d;
  let indexing: Progress | null = null;
  const ended = (say: (p: Progress) => void): void => { if (indexing) say(indexing); indexing = null; };
  index.listen({
    step: (done, total) => indexing?.step(done, total),
    built: (n) => { ended((p) => p.ok(said("indexed", { n }))); near.start(); },
    failed: (err) => ended((p) => p.fail(said("couldntBuildIndex", { why: failWhy(err) }), errText(err))),
  });
  /* the scan runs 150 ms after the last keystroke, off the query as TYPED;
     Enter and the arrows flush a pending scan first, so type-then-Enter
     opens the top row */
  let searchTimer: ReturnType<typeof setTimeout> | null = null;
  const onPage = (): boolean => session.here.kind === "results";
  const scopeNow = (): Scope => scopeOfWord(sr.options, sr.scope);
  /* an answer another tab handed over: it stands until the query or the
     scope moves, this tab answering the same query no second time (pin:
     searchActs.test › a handed answer stands) */
  let handed: Handed | null = null;
  const notReady = (): boolean => {
    const state = loadState(layer);
    if (state !== "in") { if (!handed) sr.list = listOf([], { empty: state === "failed" ? "Couldn’t load entries." : "Still loading…" }); return true; }
    if (index.complete) return false;
    /* not while an op holds the line: its report would be lost
       (pin: alertLedger.test › a newer progress retires the older handle) */
    if (!indexing && !alerts.state.busy) indexing = alerts.progress("indexing");
    index.build(renderSearch);
    return true;
  };
  /* each answer's number: close rows owed to an earlier one are dropped */
  let answers = 0;
  interface Asked { n: number; q: string; rows: IndexRow[]; scope: Scope; exact: Row[] }
  const answerClose = ({ n, q, rows, scope, exact }: Asked): void => {
    if (n !== answers || sr.answered !== q) return;
    const close = closeResults(near.pages(rows), q, scope).map((result): Row => ({ result, where: resultLabel(result, scope, journal), close: true }));
    sr.list = searchList(exact, close, "answered", sr.list.active);
    sr.close = "answered";
  };
  const showResults = (q: string): void => {
    const scope = scopeNow(), rows = index.rows();
    const exact = searchEntries(rows, q, scope).map((result): Row => ({ result, where: resultLabel(result, scope, journal), close: false }));
    sr.close = closeAsked(q) ? "pending" : "unasked";
    sr.list = searchList(exact, [], sr.close);
    const asked: Asked = { n: ++answers, q, rows, scope, exact };
    if (sr.close === "pending") setTimeout(() => near.whenBuilt(() => answerClose(asked)), 0);
  };
  const pageHash = (): string => pageHref(sr);
  const answerQuery = (q: string): void => { showResults(q); sr.answered = q; if (onPage()) session.repage({ q, scope: sr.scope }); };
  const asksFor = (h: Handed): boolean => sr.query.trim() === h.q && sr.scope === h.scope;
  const awaiting = (): boolean => onPage() && sr.answered == null;
  const renderSearch = (): void => {
    if (!sr.open) return;
    const q = sr.query.trim();
    if (handed && asksFor(handed)) { if (!notReady()) handed = null; return; }
    handed = null; sr.list = noList; sr.answered = null;
    if (!q) { sr.answered = q; return; }
    if (!notReady()) answerQuery(q);
  };
  const take = (h: Handed): void => {
    if (!awaiting() || !asksFor(h)) return;
    handed = h;
    /* handed scopes stand in only while the store is unread: their copy
       loses a shelf's books (pin: searchActs.test › scopes handed over) */
    if (loadState(layer) !== "in") sr.options = h.options;
    sr.list = { ...h.list, active: h.list.rows.length ? 0 : -1 }; sr.close = h.close; sr.answered = h.q;
  };
  const handOver = (q: string, scope: string): Handed | null =>
    sr.answered === q && sr.scope === scope && sr.close !== "pending" ? JSON.parse(JSON.stringify({ q, scope, options: sr.options, list: sr.list, close: sr.close })) : null;
  const cancelScan = (): void => { if (searchTimer) clearTimeout(searchTimer); searchTimer = null; };
  const flushScan = (): void => { if (searchTimer) { cancelScan(); renderSearch(); } };
  const pageKeeps = (open: boolean): boolean => !open && onPage();
  /* `keep`: the scope chosen, else the entry's own */
  const listScopes = (keep: string | null): void => {
    const home = searchHome(session.here, todayKey());
    sr.options = scopeOptions(home.date, home.tag, { keys: Object.keys(layer.cache), journal: journal, shelvesMd: shelvesText(layer.cache) });
    sr.scope = chosenScope(sr.options, keep, defaultScope(home.date, home.tag), loadState(layer) === "in");
  };
  const openRow = (open: boolean): void => {
    if (sr.open === open || pageKeeps(open)) return;
    cancelScan();
    sr.open = open;
    sr.answered = null;
    if (!open) { session.focusText(); return; }
    opened();
    session.save.flush();
    listScopes(onPage() ? sr.scope : null);
    setTimeout(() => focusRow(), 0);
    renderSearch();
  };
  const toggleSearch = openRow;
  const chooseScope = (word: string): void => { sr.scope = word; cancelScan(); renderSearch(); };
  const press = (): void => {
    if (!sr.open) { openRow(true); return; }
    const next = widened(scopeNow());
    if (!next) { openRow(false); return; }
    chooseScope(scopeWord(next));
    focusRow();
  };
  const querySearch = (q: string): void => { sr.query = q; sr.answered = null; cancelScan(); searchTimer = setTimeout(() => { searchTimer = null; renderSearch(); }, 150); };
  const scopeSearch = (at: number): void => { chooseScope(scopeWord(sr.options[at]?.scope ?? SCOPE_EVERYTHING)); };
  const walkSearch = (dir: 1 | -1): void => {
    flushScan();
    sr.list = walked(sr.list, dir);
  };
  const pickSearch = (i: number): void => {
    const row = sr.list.rows[i];
    if (!row) return;
    openRow(false);
    session.jump(row.result.date, row.result.tag, { q: row.result.q, nth: row.result.nth });
  };
  const rowHash = (i: number): string => rowHref(sr.list.rows[i].result);
  const enterSearch = (newTab = false): void => {
    flushScan();
    if (sr.list.active < 0) return;
    if (!onPage()) pickSearch(sr.list.active);
    else if (newTab) openTab(rowHash(sr.list.active));
    else session.goto(rowHash(sr.list.active));
  };
  const openPage = (newTab: boolean): void => {
    if (!sr.query.trim()) return;
    if (newTab) openTab(pageHash()); else session.goto(pageHash());
  };
  /* the row drawn as the page, to be closed when an entry is followed */
  let pageDrawn = false;
  const arrived = (): void => {
    const here = session.here;
    if (here.kind === "entry") { if (pageDrawn) { pageDrawn = false; openRow(false); } return; }
    pageDrawn = true;
    sr.query = here.page.q;
    sr.scope = here.page.scope;
    if (loadState(layer) !== "in" || !index.complete) handoff.ask(here.page, take);
    if (!sr.open) { openRow(true); return; }
    listScopes(sr.scope);
    setTimeout(() => focusRow(), 0);
    renderSearch();
  };
  return {
    toggle: toggleSearch, press, query: querySearch, scope: scopeSearch, walk: walkSearch, pick: pickSearch, enter: enterSearch,
    hover: (i: number) => { sr.list = hovered(sr.list, i); },
    /* the scopes listed again: the load lists books the row opened without */
    reanswer: () => { if (!sr.open) return; listScopes(sr.scope); renderSearch(); },
    openPage, arrived, handOver,
    left: () => { cancelScan(); handed = null; Object.assign(sr, { query: "", list: noList, answered: null, close: "unasked" }); },
  };
}
