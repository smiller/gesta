import { test, expect } from "vitest";
import { memEntryStore, type EntryStore } from "../store/store.ts";
import { entryLayer, type EntryAlerts } from "../store/entries.ts";
import { asAddress, entryKey } from "../store/keys.ts";
import { alertWords, type Said } from "../model/alertText.ts";
import { arrivals } from "./arrival.ts";

const quiet: EntryAlerts = { owner: () => ({ raise: () => {}, resolve: () => {} }), raise: () => {} };
const settled = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
/* one tab over a real store: its whole read held until `load` says how it ends */
function world(rows: Record<string, string> = {}) {
  const mem = memEntryStore(), did: string[] = [];
  let address = "#2026-01-01", refusing = false, drawn: string | null = null, ended: { in(): void; failed(): void };
  const whole = new Promise<void>((yes, no) => { ended = { in: yes, failed: () => no(new Error("not read")) }; });
  const store: EntryStore = { ...mem, all: () => whole.then(() => mem.all()), get: (key) => (refusing ? Promise.reject(new Error("refused")) : mem.get(key)) };
  const layer = entryLayer(store, quiet);
  const arrival = arrivals({
    layer,
    address: { now: () => asAddress(address), put: (a) => { address = a; } },
    leave: (then) => Promise.resolve().then(() => { did.push("wrote"); then(); }),
    came: (page) => { if (page) did.push("results " + page.q); },
    onScreen: () => ({ address: asAddress("#" + (drawn ?? TODAY)), drawn: drawn !== null }),
    open: (h) => { const key = drawn = entryKey(h.date, h.tag); did.push(key + ": " + layer.entryMd(key)); },
    refuse: (why: Said) => { did.push("refused: " + alertWords(why)); },
  });
  const seeded = Promise.all(Object.entries(rows).map(([k, md]) => mem.foreignSet(k, md)));
  const warmed = seeded.then(() => layer.warm());
  return {
    arrival, mem,
    refuseReads: (on: boolean) => { refusing = on; },
    address: () => address,
    go: async (to: string) => { did.length = 0; address = "#" + to; await seeded; void arrival.follow(); await settled(); return shown(); },
    load: async (how: "in" | "failed") => { did.length = 0; ended[how](); await warmed; const owed = await arrival.loadEnded(); await settled(); return { owed, did: shown() }; },
  };
  function shown(): string[] { return did.filter((d) => d !== "wrote"); }
}
const TODAY = "2026-12-22", DAY = "2026-09-01", TAG = "2026-09-01/Aside", PAGE = "commonplace/Books", BOOK = "bookshelf/Keats, John";
const KINDS = [DAY, TAG, PAGE, BOOK];
const FULL = Object.fromEntries(KINDS.map((k) => [k, "text"]));
type World = ReturnType<typeof world>;
/* where each address goes, asked one after another */
async function goes(w: World, wanted: Record<string, string>): Promise<void> {
  const went: Record<string, string> = {};
  for (const to of Object.keys(wanted)) went[to] = (await w.go(to)).join(", ");
  expect(went).toEqual(wanted);
}
const OPENED = Object.fromEntries(KINDS.map((k) => [k, k + ": text"]));
/* followed while the entries load, then the load's end */
async function through(w: World, to: string, end: "in" | "failed"): Promise<string> {
  const before = (await w.go(to)).join(", "), { owed, did } = await w.load(end);
  return before + (owed ? " | waited | " : " | ") + did.join(", ");
}

test("while the entries load, an address stored opens from its own row; a day with none opens blank, any other waits for the load to answer", async () => {
  for (const key of KINDS) expect(await through(world(FULL), key, "in")).toBe(key + ": text | ");
  expect(await through(world(), DAY, "in")).toBe(DAY + ":  | ");
  expect(await through(world(), TAG, "in")).toBe(" | waited | " + TAG + ": ");
  expect(await through(world(), PAGE, "in")).toBe(" | waited | " + PAGE + ": ");
  expect(await through(world(), BOOK, "in")).toBe(" | waited | refused: no such author, " + TODAY + ": ");
});
test("a row refused while the entries load proves nothing absent: the address waits, a day too, and opens with its text", async () => {
  for (const key of KINDS) {
    const w = world(FULL);
    w.refuseReads(true);
    expect(await through(w, key, "in")).toBe(" | waited | " + key + ": text");
  }
});
test("once the entries are in, one held opens at once, one another tab wrote since is read first, and one with no row opens blank or is refused", async () => {
  const w = world(FULL), added = "bookshelf/Keats, John/Odes";
  await through(w, "2026-01-01", "in");
  await w.mem.foreignSet(added, "new");
  await goes(w, { ...OPENED, [added]: added + ": new", "commonplace/None": "commonplace/None: ", "bookshelf/None": "refused: no such author", "bookshelf/Keats, John/None": "refused: no such book" });
});
test("once the load has failed, an address is read from its own row, and a book with none is refused as unread, never as missing", async () => {
  const w = world(FULL);
  await through(w, "2026-01-01", "failed");
  await goes(w, { ...OPENED, "commonplace/None": "commonplace/None: ", "bookshelf/None": "refused: couldn’t load entries — reload first" });
});
test("an address waiting as the load fails is answered then", async () => {
  expect(await through(world(), TAG, "failed")).toBe(" | waited | " + TAG + ": ");
  expect(await through(world(), BOOK, "failed")).toBe(" | waited | refused: couldn’t load entries — reload first, " + TODAY + ": ");
});
test("a refusal puts the address back to the entry on screen; with none there, today opens, read from its own row", async () => {
  for (const end of ["in", "failed"] as const) {
    const w = world({ [TODAY]: "today's text" });
    await through(w, "search?q=sister&in=everything", end);
    expect((await w.go(BOOK)).slice(1)).toEqual([TODAY + ": today's text"]);
    expect(w.address()).toBe("#" + TODAY);
    expect((await w.go("bookshelf/None")).length).toBe(1);
    expect(w.address()).toBe("#" + TODAY);
  }
});
test("an address in other capitals becomes the standing entry's once the entries are in, its query kept", async () => {
  const w = world(FULL);
  expect(await w.go("commonplace/books?h=text")).toEqual([]);
  expect(await w.load("in")).toEqual({ owed: true, did: [PAGE + ": text"] });
  expect(w.address()).toBe("#commonplace/Books?h=text");
});
test("a later address drops the one still being read, and one waiting; what was typed is written before either opens", async () => {
  const w = world(FULL);
  void w.go(PAGE);
  expect(await w.go(DAY)).toEqual([DAY + ": text"]);
  expect(await w.go("commonplace/None")).toEqual([]);
  expect(await w.go(TAG)).toEqual([TAG + ": text"]);
  expect(await w.load("in")).toEqual({ owed: false, did: [] });
});
test("the results page is no entry: nothing is read or opened, nor owed at the load's end", async () => {
  const w = world(FULL);
  expect(await w.go("search?q=sister&in=everything")).toEqual(["results sister"]);
  expect(await w.load("in")).toEqual({ owed: false, did: [] });
});
test("an address never followed is owed at the load's end", async () => {
  expect(await world({ "2026-01-01": "text" }).load("in")).toEqual({ owed: true, did: ["2026-01-01: text"] });
});
