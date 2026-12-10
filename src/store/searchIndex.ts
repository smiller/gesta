/* Memoised on the exact stored markdown, so a rebuild re-flattens only what
   moved and needs no invalidation hook. The flatten is a PARSE, MEASURED at
   4.4 s over the whole mirror under node (123 MB, 13,565 files) against
   0.15 s to lowercase the raw text, so the first build is CHUNKED, each
   step working until its deadline (pin: searchIndex.test › the chunked
   build stops at its deadline and resumes) */
import { searchFold, type IndexRow } from "./search.ts";
import { readingOrder, parentsIn, type StoreOrder } from "./readingOrder.ts";
import { linksOf, type OrderMemo } from "./contents.ts";
import type { Known, KeptRow } from "./indexStore.ts";

/* cyrb53: a text's fingerprint, its length beside it — a kept text is used
   only for the markdown it was made from (pin: searchIndex.test › a
   fingerprint is the text's own) */
export function fingerprint(s: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return s.length + ":" + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export interface SearchIndex {
  /* flatten until the deadline; how far it got. Repeated until done. */
  step(deadlineMs: number): { done: number; total: number };
  readonly complete: boolean;
  /* any entry whose text moved is re-flattened here, so a search after an
     edit needs no invalidation (pin: searchIndex.test › rows over the
     non-blank entries, flattened once and reused until the text moves) */
  rows(): IndexRow[];
  /* texts kept from an earlier launch, used where the markdown is the same */
  know(known: Known): void;
  /* the texts parsed since the last call, for keeping */
  made(): KeptRow[];
  /* kept keys no longer in the cache */
  stale(): string[];
}
/* `parser`: what made the texts, so a kept text outlives no change to it
   (pin: searchIndex.test › a kept text made by another parser) */
export function searchIndex(cache: Record<string, string>, flatten: (md: string) => string, now: () => number = () => performance.now(), parser = ""): SearchIndex {
  const memo: Record<string, { md: string; text: string; lower: string }> = Object.create(null);
  let known: Known = Object.create(null), keptKeys = new Set<string>();
  const parsed = new Map<string, KeptRow>();
  let toBuild: { keys: string[]; parents: Set<string> } | null = null, at = 0, built = false;
  const entry = (key: string): { text: string; lower: string } | null => {
    const md = cache[key];
    if (!md || !md.trim()) return null;
    const m = memo[key];
    if (m && m.md === md) return m;
    /* a text the model refuses is indexed as its markdown: the build never
       stops on one entry, and the entry is still found by its words (pin:
       searchIndex.test › an entry whose flatten throws is indexed as its
       raw markdown) */
    let text: string;
    const sig = (parser ? parser + ":" : "") + fingerprint(md), kept = known[key];
    if (kept && kept.sig === sig) text = kept.text;
    else {
      try { text = flatten(md); } catch { text = md; }
      parsed.set(key, { k: key, sig, text });
    }
    const fresh = { md, text, lower: searchFold(text) };
    memo[key] = fresh;
    return fresh;
  };
  const split = (key: string): { date: string; tag: string | null } => {
    const cut = key.indexOf("/");
    return cut === -1 ? { date: key, tag: null } : { date: key.slice(0, cut), tag: key.slice(cut + 1) };
  };
  /* the order is kept while the KEY SET and what it was read from stand: a
     scan per keystroke re-ordered every key before it read a byte (pin:
     searchIndex.test › rows in reading order) */
  let orderSig = "", ordered: StoreOrder = { order: [], stands: () => true };
  const linksMemo: OrderMemo = new Map(), text = (k: string): string => cache[k] ?? "";
  const currentOrder = (): string[] => {
    const keys = Object.keys(cache), sig = JSON.stringify(keys);   /* a key may hold any character; the join is unambiguous */
    if (sig !== orderSig || !ordered.stands()) { orderSig = sig; ordered = readingOrder(keys, text, linksMemo); }
    return ordered.order;
  };
  return {
    step(deadlineMs) {
      if (!toBuild) { const keys = Object.keys(cache); toBuild = { keys, parents: parentsIn(keys) }; }
      const { keys, parents } = toBuild;
      /* each page's links are read here, under the deadline: read all at once
         by the first order, they held the page a quarter of a second (pin:
         searchIndex.test › a step reads no entry past its deadline) */
      while (at < keys.length && now() < deadlineMs) { const k = keys[at]; entry(k); if (parents.has(k)) linksOf(k, text(k), linksMemo); at++; }
      /* built: the kept texts are in the memo or no longer wanted; only their keys stay */
      if (at >= keys.length) { currentOrder(); known = Object.create(null); built = true; }
      return { done: at, total: keys.length };
    },
    get complete() { return built; },
    know(k) { known = k; keptKeys = new Set(Object.keys(k)); },
    made() { const out = [...parsed.values()]; parsed.clear(); return out; },
    stale() { const out = [...keptKeys].filter((k) => !(k in cache)); for (const k of out) keptKeys.delete(k); return out; },
    rows() {
      const out: IndexRow[] = [];
      for (const key of currentOrder()) {
        const e = entry(key);
        if (e) out.push({ ...split(key), text: e.text, lower: e.lower });
      }
      return out;
    },
  };
}
