import type { IndexRow } from "./search.ts";
import { WORD, skeleton } from "./closeWords.ts";

/* a word shorter than four letters is too common to find a page by */
export const INDEXED_LETTERS = 4;
export function skeletonsOf(lower: string): Set<string> {
  const out = new Set<string>();
  for (const m of lower.matchAll(WORD)) if (m[0].length >= INDEXED_LETTERS) out.add(skeleton(m[0]));
  return out;
}
/* the index read against the rows as they now stand; a page is a row's
   place among them */
export interface NearPages {
  readonly rows: readonly IndexRow[];
  /* how many pages hold a word of this skeleton */
  df(s: string): number;
  pagesWith(s: string): number[];
  holds(s: string, page: number): boolean;
  /* on a hundredth of the bookshelf's pages or fewer */
  rare(s: string): boolean;
}
export interface NearIndex {
  /* index until the deadline; whether it is complete */
  step(rows: readonly IndexRow[], deadlineMs: number): boolean;
  readonly complete: boolean;
  pages(rows: readonly IndexRow[]): NearPages;
}
const keyOf = (r: IndexRow): string => (r.tag === null ? r.date : r.date + "/" + r.tag);
const RARE_SHARE = 0.01;
function holdsSorted(a: Int32Array, id: number): boolean {
  let lo = 0, hi = a.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (a[mid] < id) lo = mid + 1; else hi = mid; }
  return a[lo] === id;
}
interface Snapshot { lowers: string[]; byKey: Map<string, number>; postings: Map<string, Int32Array> }
interface Placed { fromSnap: Int32Array; toSnap: Int32Array; moved: Map<number, Set<string>>; shelf: number }
/* the pages written, added or deleted since the snapshot: a written or
   added page is read as it stands, a deleted one not at all */
function placed(snap: Snapshot, rows: readonly IndexRow[], fresh: (r: IndexRow) => Set<string>): Placed {
  const p: Placed = { fromSnap: new Int32Array(snap.lowers.length).fill(-1), toSnap: new Int32Array(rows.length).fill(-1), moved: new Map(), shelf: 0 };
  rows.forEach((r, i) => {
    if (r.date === "bookshelf") p.shelf++;
    const id = snap.byKey.get(keyOf(r)) ?? -1;
    if (snap.lowers[id] === r.lower) { p.fromSnap[id] = i; p.toSnap[i] = id; } else p.moved.set(i, fresh(r));
  });
  return p;
}
function readAgainst(snap: Snapshot, rows: readonly IndexRow[], fresh: (r: IndexRow) => Set<string>): NearPages {
  const { fromSnap, toSnap, moved, shelf } = placed(snap, rows, fresh);
  const movedWith = (s: string): number[] => [...moved].filter(([, words]) => words.has(s)).map(([page]) => page);
  const df = (s: string): number => (snap.postings.get(s)?.length ?? 0) + movedWith(s).length;
  const kept = (s: string): number[] => [...(snap.postings.get(s) ?? [])].map((id) => fromSnap[id]).filter((page) => page >= 0);
  const inSnap = (s: string, id: number): boolean => { const a = snap.postings.get(s); return !!a && holdsSorted(a, id); };
  return {
    rows, df,
    pagesWith: (s) => kept(s).concat(movedWith(s)),
    holds: (s, page) => (toSnap[page] < 0 ? !!moved.get(page)?.has(s) : inSnap(s, toSnap[page])),
    rare: (s) => df(s) <= Math.max(1, shelf * RARE_SHARE),
  };
}
export function nearIndex(now: () => number = () => performance.now()): NearIndex {
  let lowers: string[] | null = null, keys: string[] = [], at = 0, snap: Snapshot | null = null;
  const building = new Map<string, number[]>();
  const freshMemo = new Map<string, { lower: string; words: Set<string> }>();
  const fresh = (r: IndexRow): Set<string> => {
    const k = keyOf(r), m = freshMemo.get(k);
    if (m && m.lower === r.lower) return m.words;
    const words = skeletonsOf(r.lower);
    freshMemo.set(k, { lower: r.lower, words });
    return words;
  };
  const finish = (): void => {
    const postings = new Map<string, Int32Array>();
    for (const [s, ids] of building) postings.set(s, Int32Array.from(ids));
    building.clear();
    snap = { lowers: lowers!, byKey: new Map(keys.map((k, i) => [k, i])), postings };
  };
  return {
    step(rows, deadlineMs) {
      if (snap) return true;
      if (!lowers) { lowers = rows.map((r) => r.lower); keys = rows.map(keyOf); }
      for (; at < lowers.length && now() < deadlineMs; at++) {
        for (const s of skeletonsOf(lowers[at])) { let ids = building.get(s); if (!ids) building.set(s, ids = []); ids.push(at); }
      }
      if (at >= lowers.length) finish();
      return !!snap;
    },
    get complete() { return !!snap; },
    pages(rows) {
      if (!snap) throw new Error("the close-match index is not yet built");
      return readAgainst(snap, rows, fresh);
    },
  };
}
