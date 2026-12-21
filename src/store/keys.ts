/* the ONE spelling of "is this a day key": a key one site accepts and another
   rejects is a silently unroutable or unexportable entry (pin: keys.test ›
   isDayKey accepts the date shape and nothing else) */
export const DATE_KEY_SRC = "\\d{4}-\\d{2}-\\d{2}";
export const DATE_KEY_RE = new RegExp("^" + DATE_KEY_SRC + "$");
export function isDayKey(key: string): boolean { return DATE_KEY_RE.test(key); }
/* the reserved word in the date slot that holds the named, non-dated pages —
   not date-shaped, so no real day can collide */
export const COMMONPLACE_KEY = "commonplace";
/* OUTSIDE page750.*: every file:// page shares one storage origin (MEASURED
   in Helium), and this app never reads the old databases (pin: keys.test ›
   the storage namespace sits outside page750.*) */
export const NS = "gesta.v1.";

/* A namespace an entry key's first slot can hold besides a date. A ROW per
   namespace, differing only in DATA: a guard widened from `date === COMMONPLACE_KEY`
   to a namespace test, over a body that still builds a commonplace key, is WRONG rather than
   unfinished — it files a book's sub-entries into a commonplace's list the
   moment a second row exists. Only what DIFFERS earns a column. */
export interface Namespace {
  key: string;
  noun: string;
  subNoun: string;
  /* an unknown key opens, and registers on its first save (pin: bridge › an
     unknown commonplace mints on visit) */
  mintsOnVisit: boolean;
  /* whether a reference from here carries a locator — the selection's line
     range, or the leaf it sits on. A named document or a day is not about
     that: its reference names the entry and stops. */
  refersWithLocator: boolean;
  /* whether a root's KEY and its LABEL are different strings: a book's root is
     an author, keyed "Milton, John" and labelled "John Milton" by the entry's
     own heading. A commonplace's name is the label (pin: keys.test ›
     titlesRoots) */
  titledRoots: boolean;
  /* whether a reference reads a DIVISION WORD plus a number as a numeral —
     "Book 1", "Scène 2". False for commonplaces: MEASURED, "Books 1–25" read
     as a division swallowed the whole commonplace's name. */
  numeralDivisions: boolean;
}
export const NS_COMMONPLACE: Namespace = {
  key: COMMONPLACE_KEY,
  noun: "commonplace", subNoun: "sub-entry",
  mintsOnVisit: true, refersWithLocator: false, titledRoots: false, numeralDivisions: false,
};
export const NS_BOOK: Namespace = {
  key: "bookshelf",
  /* "author": not every root is one — Doctor Who is a series — but they ran
     18 to 1 (MEASURED). Deeper than one level the sub noun still applies,
     so a scene of a play confirms as a "book". */
  noun: "author", subNoun: "book",
  mintsOnVisit: false, refersWithLocator: true, titledRoots: true, numeralDivisions: true,
};
/* a null-prototype map: a hand-typed #constructor or #__proto__ has to answer
   "not a namespace" (pin: keys.test › nsOf answers the namespace rows and
   nothing hand-typed) */
export const KEYED_NS: Record<string, Namespace> = Object.create(null);
for (const ns of [NS_COMMONPLACE, NS_BOOK]) KEYED_NS[ns.key] = ns;
export const NS_KEYS: string[] = Object.keys(KEYED_NS);
/* the descriptor an entry key's date slot names — null on a day, and on any
   first slot that is neither. Day-facing guards still ask isDayKey: a hash
   that routes nowhere would pass !nsOf. */
export function nsOf(date: string): Namespace | null { return KEYED_NS[date] || null; }
/* a namespace's nouns in the plural: an entry, entries (pin: keys.test › plural) */
export const plural = (noun: string): string => (noun.endsWith("y") ? noun.slice(0, -1) + "ies" : noun + "s");

export function todayKey(): string {
  const d = new Date();
  return d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}
export function prettyDate(key: string): string {
  const p = key.split("-");
  const weekday = new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(undefined, { weekday: "long" });
  return weekday + ", " + dateLabel(key);
}
export const MONTH_NAMES = ["january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december"];
/* English-fixed where prettyDate's weekday is locale-aware: these can end up
   in text that travels, a pasted link label (pin: keys.test › date labels:
   English-fixed months) */
export function monthLabel(n: number): string {
  const m = MONTH_NAMES[n - 1] || "";
  return m.charAt(0).toUpperCase() + m.slice(1);
}
export function dateLabel(key: string): string {
  const p = key.split("-");
  return +p[2] + " " + monthLabel(+p[1]) + " " + p[0];
}

/* the ONE spelling of "split a keyed tag". Four fields because depth is
   uncapped and the two ends of a path are different questions: `name` the
   ROOT, `sub` whether anything sits under it, `parent` the immediate
   parent's path or null at the root, `leaf` the last segment (pin: keys.test
   › tagParts: the four fields, and their divergence past depth 2) */
export interface TagParts { name: string; sub: boolean; parent: string | null; leaf: string }
export function tagParts(tag: string): TagParts {
  const segs = tag.split("/");
  return {
    name: segs[0],
    sub: segs.length > 1,
    parent: segs.length > 1 ? segs.slice(0, -1).join("/") : null,
    leaf: segs[segs.length - 1],
  };
}
export const under = (at: string, root: string): boolean => at === root || at.startsWith(root + "/");
/* the ONE join every entry is filed under */
export function entryKey(date: string, tag?: string | null): string { return date + (tag ? "/" + tag : ""); }
export function splitKey(ekey: string): [string, string | null] {
  const slash = ekey.indexOf("/");
  return slash === -1 ? [ekey, null] : [ekey.slice(0, slash), ekey.slice(slash + 1)];
}
/* encodeURIComponent leaves ( ) literal, but a ) closes the markdown link a
   hash rides in (pin: keys.test › encPart encodes parens beyond
   encodeURIComponent) */
export function encPart(s: string): string {
  return encodeURIComponent(s).replace(/\(/g, "%28").replace(/\)/g, "%29");
}
export interface Highlight { q?: string; nth?: number; line?: string }
/* an entry's address, the `#…` form a link carries, its parts escaped: a
   type apart from a key, whose parts are not, so the one is never taken for
   the other (pin: nav.test › an address is read with its #) */
export type Address = string & { readonly __address: true };
/* text from outside the app's own minting taken as an address */
export const asAddress = (text: string): Address => text as Address;
function encodedTag(date: string, tag: string): string {
  return nsOf(date) ? tag.split("/").map(encPart).join("/") : encodeURIComponent(tag);
}
function hashQuery(hl?: Highlight): string {
  if (hl?.q) return "?h=" + encPart(hl.q) + (hl.nth ? "&n=" + hl.nth : "");
  return hl?.line ? "?line=" + hl.line : "";
}
export function entryHash(date: string, tag?: string | null, hl?: Highlight): Address {
  return asAddress("#" + date + (tag ? "/" + encodedTag(date, tag) : "") + hashQuery(hl));
}
/* the first ? ends the address */
export const beforeQuery = (s: string): string => s.split("?")[0];
export function capitalized(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}
export function entryNoun(date: string, tag?: string | null): string | null {
  const ns = nsOf(date);
  return ns && (tagParts(tag || "").sub ? ns.subNoun : ns.noun);
}
export function titlesRoots(ns: string): boolean {
  const desc = nsOf(ns);
  return !!(desc && desc.titledRoots);
}
/* numeric-aware, so "2" sorts before "10". Numeric collation ties DISTINCT
   names ("2" vs "02"), so ties break by code points: a TOTAL order, or a tied
   pair sorts unstably (pin: keys.test › byName: numeric-aware, and a TOTAL
   order). A HELD collator: an options object per call defeats the engine's
   collator cache (MEASURED 1.5µs a call against 0.10µs held). */
export const nameColl = new Intl.Collator(undefined, { numeric: true });
export function byName(a: string, b: string): number {
  return nameColl.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);
}
