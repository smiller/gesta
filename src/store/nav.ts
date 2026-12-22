import { isDayKey, nsOf, todayKey, asAddress, beforeQuery, encPart, entryHash, entryKey, type Address, type Highlight } from "./keys.ts";
import { entryName } from "./names.ts";
import { registered, standingKey } from "./lists.ts";

export interface HashParts { date: string; tag: string | null; hl: Highlight | null }
/* The today fallback — an undecodable escape, a bare or empty #commonplace/, an
   empty interior segment — drops the highlight payload with it, or it would
   select some innocent passage in today's entry. Trailing empties are the
   parent: #commonplace/Name/ is the commonplace itself.
   (pin: nav.test › hashParts: a commonplace routes; anything less falls back)
   (pin: nav.test › hashParts: a commonplace hierarchy at any depth) */
export function hashParts(a: Address): HashParts {
  return entryAt(a) ?? { date: todayKey(), tag: null, hl: null };
}
/* the entry an address names, or null where hashParts falls back; text
   without the leading # names none */
export function entryAt(a: Address): HashParts | null {
  return a.startsWith("#") ? namedBy(a.slice(1)) : null;
}
export const namesEntry = (a: Address): boolean => entryAt(a) !== null;
const keyOf = (p: Pick<HashParts, "date" | "tag">): string => (p.tag === null ? p.date : p.date + "/" + p.tag);
export function sameEntry(a: Address, b: Address): boolean {
  const e = entryAt(a), f = entryAt(b);
  return !!e && !!f && keyOf(e) === keyOf(f);
}
export function holdsEntry(a: Address, at: Pick<HashParts, "date" | "tag">): boolean {
  const e = entryAt(a);
  if (!e) return false;
  const k = keyOf(at), held = keyOf(e);
  return k === held || k.startsWith(held + "/");
}
function searchedFor(query: string): Highlight | null {
  try {
    const m = query.match(/(?:^|&)h=([^&]*)(?:&n=(\d+))?/);
    return m?.[1] ? { q: decodeURIComponent(m[1]), nth: parseInt(m[2], 10) || 0 } : null;
  } catch { return null; }
}
function highlightOf(raw: string): Highlight | null {
  const qpos = raw.indexOf("?");
  if (qpos === -1) return null;
  const query = raw.slice(qpos + 1);
  const line = query.match(/(?:^|&)line=([1-9]\d*(?:\.\d+|[a-z])?|\[\d+\])(?:&|$)/);
  return searchedFor(query) ?? (line ? { q: "", nth: 0, line: line[1] } : null);
}
function tagPath(tag: string | null): string | null {
  const parts = (tag || "").split("/").map(entryName);
  while (parts.length > 1 && !parts[parts.length - 1]) parts.pop();
  return parts.indexOf("") === -1 ? parts.join("/") : null;
}
function namedBy(whole: string): HashParts | null {
  const hl = highlightOf(whole);
  const raw = beforeQuery(whole);
  const slash = raw.indexOf("/");
  const date = slash === -1 ? raw : raw.slice(0, slash);
  let tag: string | null;
  try { tag = slash === -1 ? null : decodeURIComponent(raw.slice(slash + 1)); }
  catch { return null; }
  if (nsOf(date)) {
    const path = tagPath(tag);
    return path === null ? null : { date, tag: path, hl };
  }
  if (!isDayKey(date)) return null;
  return { date, tag: tag || null, hl };
}
/* the address of the entry standing under this one's name in other capitals,
   or null: opened as typed, it was a blank page, and typing there made a
   second entry whose file is the first's (pin: entries left and renamed ›
   an address in other capitals) */
export function standingAddress(keys: string[], a: Address): Address | null {
  const e = entryAt(a);
  if (!e?.tag || registered(keys, e.date, e.tag)) return null;
  const key = entryKey(e.date, e.tag), there = standingKey(keys, key, key);
  return there === key ? null : asAddress(entryHash(e.date, there.slice(e.date.length + 1)) + a.slice(beforeQuery(a).length));
}
/* the results page: no entry, so "search" can never be a day or a namespace */
const SEARCH_PAGE = "#search?";
export interface SearchPage { q: string; scope: string }
export function searchPageHash(q: string, scope: string): Address {
  return asAddress(SEARCH_PAGE + "q=" + encPart(q) + "&in=" + encPart(scope));
}
/* what is in front of a reader: an entry, or the results page */
export type Here = { kind: "entry"; date: string; tag: string | null } | { kind: "results"; page: SearchPage };
/* null once the address is no longer a results page's: a result followed
   before the rewrite keeps its own */
export const repaged = (at: Address, page: SearchPage): Address | null => (searchPageAt(at) ? searchPageHash(page.q, page.scope) : null);
export function searchPageAt(a: Address): SearchPage | null {
  if (!a.startsWith(SEARCH_PAGE)) return null;
  const params = a.slice(SEARCH_PAGE.length).split("&");
  const value = (name: string): string => {
    const p = params.find((x) => x.startsWith(name + "="));
    return p ? decodeURIComponent(p.slice(name.length + 1)) : "";
  };
  try { return { q: value("q"), scope: value("in") }; } catch { return null; }
}
/* A full URL copied from the address bar is an internal link in external
   clothing; a link to a different deploy or file is genuinely external.
   The raw slice keeps the percent-escapes byte-intact.
   (pin: nav.test › internalHash: same origin and path is this document) */
export function internalHash(href: string, docHref: string = location.href): Address | null {
  const hashAt = href.indexOf("#");
  if (hashAt < 0) return null;
  try {
    const url = new URL(href, docHref), doc = new URL(docHref);
    return url.origin === doc.origin && url.pathname === doc.pathname ? asAddress(href.slice(hashAt)) : null;
  } catch { return null; }
}
/* a same-document URL mints as its bare fragment, portable across deploys
   (pin: nav.test › makeHref: a same-document URL mints as its bare fragment) */
export function makeHref(url: string, docHref: string = location.href): string {
  const frag = internalHash(url, docHref);
  return (frag || (/^www\./i.test(url) ? "https://" + url : url)).replace(/"/g, "%22");
}
