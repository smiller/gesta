import type { Node } from "prosemirror-model";
import { entryKey, entryHash, splitKey, tagParts, asAddress, under } from "./keys.ts";
import { entryAt, internalHash, type HashParts } from "./nav.ts";
import { rewriteDoc, linkRuns, type LinkRun, type Visit } from "./links.ts";
import { parseMarkdown } from "../model/parse.ts";
import { escapeRe, mdLabel } from "./reference.ts";

export interface Relabel { was: string; now: string }
export interface EntryLinks {
  in(md: string): boolean;
  entries(cache: Record<string, string>, except: Iterable<string>): string[];
  /* each edit answers null where it changes nothing */
  removed(md: string): string | null;
  moved(md: string, placeOf: (key: string) => string, relabel?: Relabel): string | null;
  headed(md: string, heading: Relabel): string | null;
}
type Named = Pick<HashParts, "hl"> & { key: string };

/* a bare address runs to the space after it, so where it ends is not
   known: every stop at a closing bracket or a quote is tried, a name
   holding either being read whole (pin: entryLinks.test › commonplace/Notes(2)
   is found) */
function readings(m: RegExpMatchArray): string[] {
  if (m[1] !== undefined) return [m[1]];
  const run = m[2], out = [run];
  for (let i = run.length - 1; i > 0; i--) if (run[i] === ")" || run[i] === "'") out.push(run.slice(0, i));
  return out;
}

/* THE LINKS TO ONE ENTRY AND TO WHAT IS UNDER IT, read by the key each names,
   so what is found, moved, removed and left is one set (pin: entryLinks.test ›
   a link to an entry, in every form) */
export function linksTo(key: string, docHref: string = location.href): EntryLinks {
  const ns = splitKey(key)[0], mark = "#" + ns + "/";
  const addresses = new RegExp("<[^<>\\n]*#" + escapeRe(ns) + "/([^<>\\n]*)>|#" + escapeRe(ns) + "/([^\\s\"<>\\]]*)", "g");
  /* kept for the act: a rename asks and then edits the same texts, and parsing
     is most of its time */
  const parsed = new Map<string, Node | null>();
  function docOf(md: string): Node | null {
    const held = parsed.get(md);
    if (held !== undefined) return held;
    let doc: Node | null;
    try { doc = parseMarkdown(md); } catch { doc = null; }
    parsed.set(md, doc);
    return doc;
  }
  function named(href: string): Named | null {
    const p = entryAt(href.startsWith("#") ? asAddress(href) : internalHash(href, docHref) ?? asAddress(""));
    const at = p && entryKey(p.date, p.tag);
    return at && under(at, key) ? { key: at, hl: p.hl } : null;
  }
  /* the addresses read without parsing: over a whole journal, parsing each
     entry made a rename 1,338 ms where this is 28 */
  function mayHold(md: string): boolean {
    if (!md.includes(mark)) return false;
    for (const m of md.matchAll(addresses)) if (readings(m).some((path) => named(mark + path))) return true;
    return false;
  }
  function holds(md: string): boolean {
    if (!md.includes(mark)) return false;
    const doc = docOf(md);
    return doc ? linkRuns(doc).some((run) => named(run.href)) : mayHold(md);
  }
  function edited(md: string, change: (run: LinkRun, to: Named) => ReturnType<Visit>): string | null {
    const doc = md.includes(mark) ? docOf(md) : null;
    return doc && rewriteDoc(doc, (run) => {
      const to = named(run.href);
      return to && change(run, to);
    });
  }
  return {
    in: holds,
    entries(cache, except) {
      const out = new Set(except);
      return Object.keys(cache).filter((k) => !out.has(k) && mayHold(cache[k]) && holds(cache[k])).sort();
    },
    removed: (md) => edited(md, () => ({ remove: true })),
    moved: (md, placeOf, relabel) => edited(md, (run, to) => {
      const [date, tag] = splitKey(placeOf(to.key));
      const href = entryHash(date, tag, to.hl ?? undefined);
      return relabel && to.key === key && run.text === relabel.was ? { href, text: relabel.now } : { href };
    }),
    headed(md, { was, now }) {
      if (was === now) return null;
      const bare = mdLabel(tagParts(key).leaf, "entry"), minted = [bare, mdLabel(was, bare)], label = mdLabel(now, bare);
      return edited(md, (run, to) => (to.key === key && !to.hl && run.text !== label && minted.includes(run.text) ? { text: label } : null));
    },
  };
}
