import type { Session } from "../session.ts";
import { listOf, noList, walked, hovered } from "./resultsListModel.ts";
import { shelvesText } from "./rootListing.ts";
import type { EntryLayer } from "../store/entries.ts";
import type { Journal } from "../store/reference.ts";
import type { Screen } from "./screen.svelte.ts";
import type { Alerts, Progress } from "./alertLedger.svelte.ts";
import type { IndexBuild } from "../store/indexBuild.ts";
import { searchEntries, snippetRuns, exactLink, SCOPE_EVERYTHING, type IndexRow, type Scope } from "../store/search.ts";
import { closeAsked } from "../store/closeMatch.ts";
import { closeResults } from "../store/closeResults.ts";
import type { NearBuild } from "../store/nearBuild.ts";
import type { SearchRow as Row } from "./screen.svelte.ts";
import { failWhy, errText } from "../store/files.ts";
import { said } from "../model/alertText.ts";
import { scopeOptions, defaultScope, sameScope, resultLabel, widened, scopeAtWord, scopeWord, pageHref, rowHref, searchList } from "./searchModel.ts";
import { searchPageAt, type SearchPage } from "../store/nav.ts";
import { asAddress } from "../store/keys.ts";
import { loadState } from "./journalLoad.ts";

export interface SearchDeps {
  sr: Screen["search"];
  session: Pick<Session, "current" | "save" | "focusText" | "jump" | "goto">;
  layer: Pick<EntryLayer, "cache" | "warmed" | "storeReadFailed">;
  journal: Journal;
  alerts: Pick<Alerts, "progress" | "state">;
  index: IndexBuild;
  near: NearBuild;
  opened(): void;
  focusRow(): void;
  openTab(href: string): void;
  /* the address changed in place, no step added to the history */
  replaceHash(hash: string): void;
  /* the address as it stands */
  address(): string;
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
  /* every address followed: the page's, or null for an entry's */
  showPage(page: SearchPage | null): void;
}
export function searchActs(d: SearchDeps): SearchRow {
  const { sr, session, layer, journal, alerts, index, near, opened, focusRow, openTab, replaceHash, address } = d;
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
  const scopeNow = () => sr.options[sr.scopeAt]?.scope || defaultScope(session.current.date, session.current.tag);
  const notReady = (): boolean => {
    const state = loadState(layer);
    if (state !== "in") { sr.list = listOf([], { empty: state === "failed" ? "Couldn’t load entries." : "Still loading…" }); return true; }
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
    const close = closeResults(near.pages(rows), q, scope).map((c): Row => ({ result: c, where: resultLabel(c, scope, journal), runs: c.runs, q: c.q, close: true }));
    sr.list = searchList(exact, close, "answered", sr.list.active);
    sr.close = "answered";
  };
  const showResults = (q: string): void => {
    const scope = scopeNow(), rows = index.rows();
    const link = exactLink(rows, q);
    const exact = searchEntries(rows, q, scope).map((result): Row => {
      const l = link(result);
      return { result: { ...result, nth: l.nth }, where: resultLabel(result, scope, journal), runs: snippetRuns(result.snippet, q), q: l.q, close: false };
    });
    sr.close = closeAsked(q) ? "pending" : "unasked";
    sr.list = searchList(exact, [], sr.close);
    const asked: Asked = { n: ++answers, q, rows, scope, exact };
    if (sr.close === "pending") setTimeout(() => near.whenBuilt(() => answerClose(asked)), 0);
  };
  const pageHash = (): string => pageHref(sr);
  const scopeWordNow = (): string => scopeWord(sr.options[sr.scopeAt]?.scope ?? SCOPE_EVERYTHING);
  /* rewritten only while the address is still the page's: a result
     followed before the address moved keeps its own */
  const rewritesAddress = (): boolean => sr.page && searchPageAt(asAddress(address())) !== null;
  const answerQuery = (q: string): void => { showResults(q); sr.answered = q; if (rewritesAddress()) replaceHash(pageHash()); };
  const renderSearch = (): void => {
    if (!sr.open) return;
    const q = sr.query.trim();
    sr.list = noList; sr.answered = null;
    if (!q) { sr.answered = q; return; }
    if (!notReady()) answerQuery(q);
  };
  const cancelScan = (): void => { if (searchTimer) clearTimeout(searchTimer); searchTimer = null; };
  const flushScan = (): void => { if (searchTimer) { cancelScan(); renderSearch(); } };
  const pageKeeps = (open: boolean): boolean => !open && sr.page;
  /* `keep`: the scope by its word, else the entry's own */
  const listScopes = (keep: string | null): void => {
    const c = session.current;
    sr.options = scopeOptions(c.date, c.tag, { keys: Object.keys(layer.cache), journal: journal, shelvesMd: shelvesText(layer.cache) });
    const pre = defaultScope(c.date, c.tag);
    sr.scopeAt = keep !== null ? scopeAtWord(sr.options, keep) : Math.max(0, sr.options.findIndex((o) => sameScope(o.scope, pre)));
  };
  const openRow = (open: boolean): void => {
    if (sr.open === open || pageKeeps(open)) return;
    cancelScan();
    sr.open = open;
    sr.answered = null;
    if (!open) { session.focusText(); return; }
    opened();
    session.save.flush();
    listScopes(pageScope);
    setTimeout(() => focusRow(), 0);
    renderSearch();
  };
  /* the page's scope as its address names it, while the page is up */
  let pageScope: string | null = null;
  const toggleSearch = openRow;
  const press = (): void => {
    if (!sr.open) { openRow(true); return; }
    const next = widened(scopeNow());
    if (!next) { openRow(false); return; }
    scopeSearch(sr.options.findIndex((o) => sameScope(o.scope, next)));
    focusRow();
  };
  const querySearch = (q: string): void => { sr.query = q; sr.answered = null; cancelScan(); searchTimer = setTimeout(() => { searchTimer = null; renderSearch(); }, 150); };
  const scopeSearch = (at: number): void => { sr.scopeAt = at; if (sr.page) pageScope = scopeWordNow(); cancelScan(); renderSearch(); };
  const walkSearch = (dir: 1 | -1): void => {
    flushScan();
    sr.list = walked(sr.list, dir);
  };
  const pickSearch = (i: number): void => {
    const row = sr.list.rows[i];
    if (!row) return;
    openRow(false);
    /* a close row's words are the page's own, found as written */
    session.jump(row.result.date, row.result.tag, { q: row.q, nth: row.result.nth }, !row.close);
  };
  const rowHash = (i: number): string => rowHref(sr.list.rows[i].result, sr.list.rows[i].q);
  const enterSearch = (newTab = false): void => {
    flushScan();
    if (sr.list.active < 0) return;
    if (!sr.page) pickSearch(sr.list.active);
    else if (newTab) openTab(rowHash(sr.list.active));
    else session.goto(rowHash(sr.list.active));
  };
  const openPage = (newTab: boolean): void => {
    if (!sr.query.trim()) return;
    if (newTab) openTab(pageHash()); else session.goto(pageHash());
  };
  const showPage = (page: SearchPage | null): void => {
    if (!page) { if (sr.page) { sr.page = false; pageScope = null; openRow(false); } return; }
    sr.page = true;
    pageScope = page.scope;
    sr.query = page.q;
    if (!sr.open) { openRow(true); return; }
    sr.scopeAt = scopeAtWord(sr.options, page.scope);
    setTimeout(() => focusRow(), 0);
    renderSearch();
  };
  return {
    toggle: toggleSearch, press, query: querySearch, scope: scopeSearch, walk: walkSearch, pick: pickSearch, enter: enterSearch,
    hover: (i: number) => { sr.list = hovered(sr.list, i); },
    /* the scopes listed again: the load lists books the row opened without */
    reanswer: () => { if (!sr.open) return; listScopes(pageScope ?? scopeWordNow()); renderSearch(); },
    openPage, showPage,
  };
}
