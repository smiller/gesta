import { entryKey, isDayKey, NS_KEYS } from "./keys.ts";
import { childrenOf } from "./lists.ts";
import { subEntryOrder, subEntryDisplayList, type OrderMemo } from "./contents.ts";

export interface StoreOrder { order: string[]; readFrom: Map<string, string> }

/* each page's descendants are one run of the sorted keys, found by halving:
   every page's children read from the whole store took 120 ms under one
   author of 1,236 titles; the whole store of 20,598 entries walks in
   257 ms this way */
function firstFrom(sorted: string[], s: string): number {
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (sorted[m] < s) lo = m + 1; else hi = m;
  }
  return lo;
}
const under = (sorted: string[], p: string): string[] => sorted.slice(firstFrom(sorted, p + "/"), firstFrom(sorted, p + "0"));
function walker(keys: string[], text: (k: string) => string, memo: OrderMemo) {
  const sorted = keys.slice().sort(), have = new Set(keys), readFrom = new Map<string, string>(), out: string[] = [];
  const bears = (k: string): boolean => !!text(k).trim();
  const walk = (parent: string): void => {
    const md = text(parent), order = subEntryOrder({ keys: under(sorted, parent), bearing: bears }, parent, md, memo);
    if (order.names.length) readFrom.set(parent, md);
    for (const sub of subEntryDisplayList(order, parent, bears, null)) {
      const k = entryKey(parent, sub);
      if (have.has(k)) out.push(k);
      walk(k);
    }
  };
  const visit = (k: string): void => { if (have.has(k)) out.push(k); walk(k); };
  return { out, readFrom, walk, visit };
}
const dayOf = (k: string): string | null => { const head = k.split("/")[0]; return isDayKey(head) ? head : null; };

export function readingOrder(keys: string[], text: (k: string) => string, memo: OrderMemo = new Map()): StoreOrder {
  const w = walker(keys, text, memo);
  for (const ns of NS_KEYS) for (const root of childrenOf(keys, ns)) w.visit(entryKey(ns, root));
  const days = [...new Set(keys.map(dayOf).filter((d): d is string => d !== null))].sort().reverse();
  for (const d of days) w.visit(d);
  return { order: w.out, readFrom: w.readFrom };
}
export function readingOrderUnder(keys: string[], text: (k: string) => string, root: string, memo: OrderMemo = new Map()): string[] {
  const w = walker(keys, text, memo);
  w.walk(root);
  return w.out;
}
