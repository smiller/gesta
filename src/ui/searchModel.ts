/* An option IS a scope; the fixed rows come first,
   then each keyed namespace's ROOTS only (an imported library's every
   level would run to four figures) in labelled groups, an author's its
   shelf (pin: searchModel.test › an author's group is its shelf), the open
   book unioned into its own namespace's group so a preselect can never
   name a row the list does not hold (pin: searchModel.test › the open
   unregistered book joins its own group) */
import { nsOf, tagParts, entryKey, entryHash, isDayKey, KEYED_NS, NS_KEYS, COMMONPLACE_KEY, capitalized, plural } from "../store/keys.ts";
import { searchPageHash, type Here } from "../store/nav.ts";
import type { Journal } from "../store/reference.ts";
import { SCOPE_EVERYTHING, SCOPE_JOURNAL_AND_COMMONPLACES, SCOPE_JOURNAL, SCOPE_COMMONPLACES, SEARCH_CAP, bookScope, type Scope, type Result } from "../store/search.ts";
import { rootLabel, listing, LABEL_CAP, type Listed } from "./rootListing.ts";
import { trimLabel } from "../model/trim.ts";
import type { SearchState, SearchRow, CloseState } from "./screen.svelte.ts";
import type { SearchShown } from "../published.ts";
import { listShown, listOf, type ResultsList } from "./resultsListModel.ts";

export interface ScopeOption { label: string; scope: Scope; group: string | null }
export function defaultScope(date: string, tag: string | null): Scope {
  return nsOf(date) && tag ? bookScope(date, tagParts(tag).name) : SCOPE_JOURNAL;
}
/* ⌃⌘K's next scope: the journal and a commonplace widen to the two together
   first, a bookshelf scope straight to Everything; none past Everything */
export function widened(scope: Scope): Scope | null {
  if (scope.kind === "everything") return null;
  const own = scope.kind === "journal" || scope.kind === "commonplaces" || (scope.kind === "book" && scope.ns === COMMONPLACE_KEY);
  return own ? SCOPE_JOURNAL_AND_COMMONPLACES : SCOPE_EVERYTHING;
}
/* a scope as the results page's address names it */
const SCOPE_WORDS: Record<string, string> = { everything: "everything", journalAndCommonplaces: "journal-and-commonplaces", journal: "journal", commonplaces: "commonplaces" };
export function scopeWord(scope: Scope): string {
  if (scope.kind === "book") return scope.ns + "/" + scope.book;
  if (scope.kind === "shelf") return scope.ns + ":" + scope.shelf;
  return SCOPE_WORDS[scope.kind];
}
export const pageHref = (sr: Pick<SearchState, "query" | "scope">): string => searchPageHash(sr.query.trim(), sr.scope);
export const rowHref = (r: Result): string => entryHash(r.date, r.tag, { q: r.q, nth: r.nth });
export function scopeAtWord(options: ScopeOption[], word: string): number {
  return Math.max(0, options.findIndex((o) => scopeWord(o.scope) === word));
}
export const scopeOfWord = (options: ScopeOption[], word: string): Scope => options.find((o) => scopeWord(o.scope) === word)?.scope ?? SCOPE_EVERYTHING;
/* a word not listed stands while the load may yet list it (pin:
   searchModel.test › the scope chosen is kept by its word) */
export function chosenScope(options: ScopeOption[], keep: string | null, own: Scope, loaded: boolean): string {
  const listed = (w: string): boolean => options.some((o) => scopeWord(o.scope) === w);
  if (keep !== null) return listed(keep) || !loaded ? keep : "everything";
  return listed(scopeWord(own)) ? scopeWord(own) : "everything";
}
/* the results page is no entry: its scopes are listed as from today */
export const searchHome = (here: Here, today: string): { date: string; tag: string | null } => (here.kind === "entry" ? { date: here.date, tag: here.tag } : { date: today, tag: null });
export function wordBook(word: string): { ns: string; book: string } | null {
  const cut = word.indexOf("/"), ns = word.slice(0, cut);
  return cut > 0 && Object.hasOwn(KEYED_NS, ns) ? { ns, book: word.slice(cut + 1) } : null;
}
export function nsGroupLabel(ns: string): string { return capitalized(plural(KEYED_NS[ns].noun)); }
export interface ScopeWorld { keys: string[]; journal: Journal; shelvesMd?: string }
const openBook = (open: Scope, ns: string): string | null => (open.kind === "book" && open.ns === ns ? open.book : null);
function groupOptions(ns: string, g: Listed): ScopeOption[] {
  const group = g.shelfLabel ?? nsGroupLabel(ns);
  const books = g.roots.map((r): ScopeOption => ({ label: r.label, scope: bookScope(ns, r.name), group }));
  if (g.shelf === null || g.roots.length < 2) return books;
  return [{ label: trimLabel("All " + g.shelf, LABEL_CAP), scope: { kind: "shelf", ns, shelf: g.shelf, books: new Set(g.roots.map((r) => r.name)) }, group }, ...books];
}
function nsOptions(ns: string, open: Scope, w: ScopeWorld): ScopeOption[] {
  return listing(ns, { keys: w.keys, journal: w.journal, shelvesMd: w.shelvesMd ?? "" }, openBook(open, ns), true).flatMap((g) => groupOptions(ns, g));
}
export function scopeOptions(date: string, tag: string | null, w: ScopeWorld): ScopeOption[] {
  const open = defaultScope(date, tag);
  return [
    { label: "Everything", scope: SCOPE_EVERYTHING, group: null },
    { label: "Journal and " + nsGroupLabel(COMMONPLACE_KEY), scope: SCOPE_JOURNAL_AND_COMMONPLACES, group: null },
    { label: "Journal", scope: SCOPE_JOURNAL, group: null },
    { label: nsGroupLabel(COMMONPLACE_KEY), scope: SCOPE_COMMONPLACES, group: null },
    ...NS_KEYS.flatMap((ns) => nsOptions(ns, open, w)),
  ];
}
interface OptionRun { group: string | null; at: number[]; ns: string }
const nsOfOption = (o: ScopeOption): string => (o.scope.kind === "book" || o.scope.kind === "shelf" ? o.scope.ns : "");
const runsOn = (run: OptionRun | undefined, o: ScopeOption): run is OptionRun => !!run && run.group === o.group && run.ns === nsOfOption(o);
/* the dropdown's runs of options under one optgroup: a run breaks where
   its namespace does as well as its label, so a shelf named "Commonplaces" is not
   drawn among the commonplaces, and each run is keyed by where it starts (pin:
   searchModel.test › the dropdown's runs) */
export function optionGroups(options: ScopeOption[]): { group: string | null; at: number[] }[] {
  const out: OptionRun[] = [];
  options.forEach((o, i) => {
    const last = out[out.length - 1];
    if (runsOn(last, o)) last.at.push(i); else out.push({ group: o.group, at: [i], ns: nsOfOption(o) });
  });
  return out.map(({ group, at }) => ({ group, at }));
}
/* a result row's "where": a day by its DATE (identity, not title), a commonplace by its name, a sub-entry as book › parent › leaf (the parent is what
   tells siblings-of-siblings apart), the book dropped under a scope that
   already names it; every untrusted NAME bounded on its own (pin:
   searchModel.test › a day by its date and tag) */
const scopeNames = (scope: Scope, date: string, name: string): boolean => scope.kind === "book" && scope.ns === date && scope.book === name;
function pageLabel(date: string, tag: string, scope: Scope, journal: Journal): string {
  const parts = tagParts(tag);
  const book = trimLabel(rootLabel(date, parts.name, journal), LABEL_CAP);
  if (!parts.sub) return book;
  const leaf = trimLabel(journal.heading(entryKey(date, tag)) || parts.leaf, LABEL_CAP);
  const mid = parts.parent === parts.name ? "" : trimLabel(tagParts(parts.parent!).leaf, LABEL_CAP) + " › ";
  return scopeNames(scope, date, parts.name) ? mid + leaf : book + " › " + mid + leaf;
}
export function resultLabel(r: Pick<Result, "date" | "tag">, scope: Scope, journal: Journal): string {
  if (isDayKey(r.date)) return r.tag ? r.date + " · " + trimLabel(r.tag, LABEL_CAP) : r.date;
  return r.tag ? pageLabel(r.date, r.tag, scope, journal) : "";
}
export const searchShown = (sr: SearchState, here: Here): SearchShown => ({ open: sr.open, page: here.kind === "results", answered: sr.answered, close: sr.close, ...listShown(sr.list) });
export const CLOSE_NOTE = "The same words, but for punctuation, spelling or words left out; what differs is unmarked.";
export const CLOSE_DIVIDER = "Close matches — the same words, but for punctuation, spelling or words left out; what differs is unmarked";

const many = (n: number, what: string): string => n.toLocaleString("en-US") + " " + what + (n === 1 ? "" : "es");
function exactPart(found: number, capped: boolean): string {
  if (capped) return "Showing the first " + many(SEARCH_CAP, "exact match") + " — narrow your search";
  return found ? many(found, "exact match") : "No exact matches";
}
function closePart(n: number, state: CloseState): string {
  if (state === "pending") return "close matches still to come";
  return n ? many(n, "close match") : "no close matches";
}
/* the exact rows, then the close ones: `keep` the active row, kept as the close rows come */
export function searchList(exact: SearchRow[], close: SearchRow[], state: CloseState, keep = -1): ResultsList<SearchRow> {
  const base = listOf(exact, { empty: "No matches.", cap: SEARCH_CAP });
  if (state === "unasked") return base;
  const rows = base.rows.concat(close);
  const active = keep >= 0 && keep < rows.length ? keep : rows.length ? 0 : -1;
  return { rows, active, count: exactPart(base.rows.length, exact.length > SEARCH_CAP) + " · " + closePart(close.length, state), empty: "" };
}
export const closeFrom = (l: ResultsList<SearchRow>): number => l.rows.findIndex((r) => r.close);
