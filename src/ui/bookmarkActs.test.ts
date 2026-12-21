import { test, expect, vi, beforeEach } from "vitest";
import { bookmarkActs } from "./bookmarkActs.ts";
import { bookmarkStore } from "../store/bookmarkStore.ts";
import { screenState } from "./screen.svelte.ts";
import { journalOf } from "../store/headings.ts";

beforeEach(() => {
  vi.useFakeTimers();
  return () => { vi.useRealTimers(); };
});

function rig(onPage: boolean) {
  const kept = new Map<string, string>();
  const storage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } };
  const bm = screenState(5).bookmarks, warned: string[] = [];
  let open = false;
  const marks = bookmarkStore({ seed: [], storage: () => storage, error: { raise() {}, resolve() {} }, storedKeys: () => Promise.resolve(["commonplace/Links"]) });
  const keys = ["commonplace/Links"];
  const card = bookmarkActs({
    bm, marks, journal: journalOf({}),
    session: { here: onPage ? { kind: "results", page: { q: "x", scope: "everything" } } : { kind: "entry", date: "commonplace", tag: "Links" }, save: { flush: () => Promise.resolve(true) }, goto() {}, focusText() {}, shown: () => true, insertText() {} } as never,
    raise: ((w: string) => { warned.push(w); }) as never,
    overlay: { open() {} }, panel: { isOpen: () => open, show: () => { open = true; } },
    closeOpened() {}, focusPanel() {}, caretInEntry: () => false,
    keysNow: () => keys, warmBlock: () => false, warmed: () => true,
  });
  return { bm, marks, card, warned };
}
const press = (key: string) => ({ key, metaKey: false, ctrlKey: false, altKey: false, preventDefault() {}, stopPropagation() {} }) as unknown as KeyboardEvent;

test("with no entry in front of you, the results page up, the panel offers no add and A adds nothing", async () => {
  const { bm, marks, card, warned } = rig(true);
  card.open();
  card.key(press("a"));
  await vi.advanceTimersByTimeAsync(0);
  expect([bm.foot, marks.list(), warned]).toEqual([null, [], ["nothingToBookmark"]]);
});

test("on an entry the panel offers it, and A adds it", async () => {
  const { bm, marks, card } = rig(false);
  card.open();
  expect(bm.foot).toEqual({ full: false, name: "Links" });
  card.key(press("a"));
  await vi.advanceTimersByTimeAsync(0);
  expect(marks.list().map((b) => b.key)).toEqual(["commonplace/Links"]);
});
