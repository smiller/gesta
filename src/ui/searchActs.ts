import type { Session } from "../session.ts";
import { listOf, noList, walked, hovered } from "./resultsListModel.ts";
import { shelvesText } from "./rootListing.ts";
import type { EntryLayer } from "../store/entries.ts";
import type { Journal } from "../store/reference.ts";
import type { Screen } from "./screen.svelte.ts";
import type { Alerts, Progress } from "./alertLedger.svelte.ts";
import type { IndexBuild } from "../store/indexBuild.ts";
import { searchEntries, snippetRuns, SEARCH_CAP, SCOPE_EVERYTHING } from "../store/search.ts";
import { failWhy, errText } from "../store/files.ts";
import { said } from "../model/alertText.ts";
import { scopeOptions, defaultScope, sameScope, resultLabel } from "./searchModel.ts";
import { loadState } from "./journalLoad.ts";

export interface SearchDeps {
  sr: Screen["search"];
  session: Pick<Session, "current" | "save" | "focusText" | "jump">;
  layer: Pick<EntryLayer, "cache" | "warmed" | "storeReadFailed">;
  journal: Journal;
  alerts: Pick<Alerts, "progress" | "state">;
  index: IndexBuild;
  opened(): void;
  focusRow(): void;
}
export interface SearchRow {
  toggle(open: boolean): void;
  /* ⌃⌘K: opens the row on the entry's own scope, then widens it to
     Everything, then closes it, by the scope as it stands */
  press(): void;
  query(q: string): void; scope(at: number): void; walk(dir: 1 | -1): void; hover(i: number): void; pick(i: number): void; enter(): void;
  reanswer(): void;
}
export function searchActs(d: SearchDeps): SearchRow {
  const { sr, session, layer, journal, alerts, index, opened, focusRow } = d;
  let indexing: Progress | null = null;
  const ended = (say: (p: Progress) => void): void => { if (indexing) say(indexing); indexing = null; };
  index.listen({
    step: (done, total) => indexing?.step(done, total),
    built: (n) => ended((p) => p.ok(said("indexed", { n }))),
    failed: (err) => ended((p) => p.fail(said("couldntBuildIndex", { why: failWhy(err) }), errText(err))),
  });
  /* the scan runs 150 ms after the last keystroke, off the query as TYPED;
     Enter and the arrows flush a pending scan first, so type-then-Enter
     opens the top row */
  let searchTimer: ReturnType<typeof setTimeout> | null = null;
  const scopeNow = () => sr.options[sr.scopeAt]?.scope || defaultScope(session.current.date, session.current.tag);
  /* the query the rows on screen were built for: a row clicked after the
     query was typed on highlights what it was found for (pin: alerts and
     surfaces › a result clicked after more typing) */
  let builtFor = "";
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
  const showResults = (q: string): void => {
    const scope = scopeNow();
    const results = searchEntries(index.rows(), q, scope);
    sr.list = listOf(results.map((result) => ({ result, where: resultLabel(result, scope, journal), runs: snippetRuns(result.snippet, q) })), { empty: "No matches.", cap: SEARCH_CAP });
    builtFor = q;
  };
  const answerQuery = (q: string): void => { showResults(q); sr.answered = q; };
  const renderSearch = (): void => {
    if (!sr.open) return;
    const q = sr.query.trim();
    sr.list = noList; sr.answered = null;
    if (!q) { sr.answered = q; return; }
    if (!notReady()) answerQuery(q);
  };
  const cancelScan = (): void => { if (searchTimer) clearTimeout(searchTimer); searchTimer = null; };
  const flushScan = (): void => { if (searchTimer) { cancelScan(); renderSearch(); } };
  const openRow = (open: boolean): void => {
    if (sr.open === open) return;
    cancelScan();
    sr.open = open;
    sr.answered = null;
    if (!open) { session.focusText(); return; }
    opened();
    session.save.flush();
    const c = session.current;
    sr.options = scopeOptions(c.date, c.tag, { keys: Object.keys(layer.cache), journal: journal, shelvesMd: shelvesText(layer.cache) });
    const pre = defaultScope(c.date, c.tag);
    sr.scopeAt = Math.max(0, sr.options.findIndex((o) => sameScope(o.scope, pre)));
    setTimeout(() => focusRow(), 0);
    renderSearch();
  };
  const toggleSearch = openRow;
  const everywhere = (): number => sr.options.findIndex((o) => o.scope.kind === SCOPE_EVERYTHING.kind);
  const press = (): void => {
    if (!sr.open) { openRow(true); return; }
    if (sr.scopeAt === everywhere()) { openRow(false); return; }
    scopeSearch(everywhere());
    focusRow();
  };
  const querySearch = (q: string): void => { sr.query = q; sr.answered = null; cancelScan(); searchTimer = setTimeout(() => { searchTimer = null; renderSearch(); }, 150); };
  const scopeSearch = (at: number): void => { sr.scopeAt = at; cancelScan(); renderSearch(); };
  const walkSearch = (dir: 1 | -1): void => {
    flushScan();
    sr.list = walked(sr.list, dir);
  };
  const pickSearch = (i: number): void => {
    const row = sr.list.rows[i];
    if (!row) return;
    const q = builtFor;
    openRow(false);
    session.jump(row.result.date, row.result.tag, { q, nth: row.result.nth }, true);
  };
  const enterSearch = (): void => { flushScan(); if (sr.list.active >= 0) pickSearch(sr.list.active); };
  return {
    toggle: toggleSearch, press, query: querySearch, scope: scopeSearch, walk: walkSearch, pick: pickSearch, enter: enterSearch,
    hover: (i: number) => { sr.list = hovered(sr.list, i); },
    reanswer: () => { if (sr.open) renderSearch(); },
  };
}
