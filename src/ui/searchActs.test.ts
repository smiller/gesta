import { test, expect, vi, beforeEach } from "vitest";
import { searchActs } from "./searchActs.ts";
import { searchPageHash, type Here, type SearchPage } from "../store/nav.ts";
import { nearBuild } from "../store/nearBuild.ts";
import { entryHash } from "../store/keys.ts";
import { screenState } from "./screen.svelte.ts";
import { journalOf } from "../store/headings.ts";
import { indexBuild } from "../store/indexBuild.ts";
import { searchIndex, type SearchIndex } from "../store/searchIndex.ts";
import { memIndexKeeper } from "../store/indexStore.ts";
import { parseMarkdown } from "../model/parse.ts";
import { flattenDocText } from "../model/flatten.ts";
import { alertWords, type Said } from "../model/alertText.ts";
import { scopeWord } from "./searchModel.ts";
import type { Handed } from "./answerHandoff.ts";

beforeEach(() => {
  vi.useFakeTimers();
  return () => { vi.useRealTimers(); };
});

const atOnce = { now: () => 0, idle: (run: () => void) => { setTimeout(run, 0); }, soon: (run: () => void) => { setTimeout(run, 0); } };
interface Went { went: string[]; replaced: string[]; jumped: string[] }
const sessionAt = (here: () => Here, to: Went) => ({
  get here() { return here(); },
  save: { flush: () => Promise.resolve(true) },
  focusText() {},
  jump: (date: string, tag: string | null) => to.jumped.push(date + "/" + tag),
  goto: (hash: string) => to.went.push(hash),
  repage: (p: SearchPage) => to.replaced.push(searchPageHash(p.q, p.scope)),
});
function rig(o: { warmed?: boolean; at?: { date: string; tag: string | null }; broken?(index: SearchIndex): void } = {}) {
  const cache: Record<string, string> = { "commonplace/Links": "A link to [Horace](#commonplace/Horace) and one [outside](https://example.org/).\n", "commonplace/Horace": "Maecenas atavis edite regibus.\n" };
  const sr = screenState(5).search;
  const layer = { cache, warmed: o.warmed ?? true, storeReadFailed: false };
  const words = searchIndex(cache, (md) => flattenDocText(parseMarkdown(md)), () => 0), said: string[] = [];
  const went: string[] = [], tabs: string[] = [], replaced: string[] = [], jumped: string[] = [], focused: number[] = [];
  const asks: { page: SearchPage; got: (h: Handed) => void }[] = [];
  o.broken?.(words);
  const rows = () => words.rows();
  const entry: Here = { kind: "entry", ...(o.at ?? { date: "commonplace", tag: "Links" }) };
  let here: Here = entry;
  const row = searchActs({
    near: nearBuild(rows, atOnce, () => 0),
    sr, layer, journal: journalOf(cache), opened() {}, focusRow: () => focused.push(1),
    openTab: (href) => tabs.push(href),
    handoff: { ask: (page, got) => asks.push({ page, got }) },
    index: indexBuild({ index: words, keeper: memIndexKeeper(), schedule: atOnce, onHidden() {} }),
    session: sessionAt(() => here, { went, replaced, jumped }) as never,
    alerts: { progress: () => ({ step() {}, ok: (t: Said) => said.push(alertWords(t)), fail: (t: Said) => said.push(alertWords(t)), cancel() {} }), state: { busy: false } } as never,
  });
  const at = (page: SearchPage | null): void => { here = page ? { kind: "results", page } : entry; row.arrived(); };
  const pick = (label: string): void => row.scope(sr.options.findIndex((o) => o.label === label));
  return { sr, layer, row, said, went, tabs, replaced, jumped, focused, at, pick, asks };
}

async function asked(q: string, o: Parameters<typeof rig>[0] = {}) {
  const r = rig(o);
  r.row.toggle(true);
  r.row.query(q);
  const pending = r.sr.answered;
  await vi.advanceTimersByTimeAsync(150);
  return { ...r, pending };
}

async function handedOver(q: string): Promise<Handed> {
  const { row } = await asked(q);
  row.scope(0);
  await vi.advanceTimersByTimeAsync(0);
  return row.handOver(q, "everything")!;
}

test("a typed query stands unanswered until its scan has run, then the rows and the query they answer are published together", async () => {
  const { sr, row, pending } = await asked("outside");
  expect([pending, sr.answered, sr.list.rows.map((r) => r.result.tag)]).toEqual([null, "outside", ["Links"]]);
  row.query("outside l");
  expect(sr.answered).toBe(null);
});

test("a query with no hit is answered by the no-matches line", async () => {
  const { sr } = await asked("zzz");
  expect(sr).toMatchObject({ answered: "zzz", list: { rows: [], empty: "No matches." } });
});

test("while the journal loads a query stands unanswered; the load's reanswer answers it", async () => {
  const { sr, layer, row } = await asked("outside", { warmed: false });
  expect(sr).toMatchObject({ answered: null, list: { empty: "Still loading…" } });
  layer.warmed = true;
  row.reanswer();
  await vi.advanceTimersByTimeAsync(0);
  expect(sr.answered).toBe("outside");
});

test("a closed search answers nothing", async () => {
  const { sr, row } = await asked("outside");
  row.toggle(false);
  expect(sr.answered).toBe(null);
});

const chosen = (sr: ReturnType<typeof rig>["sr"]): string | undefined => sr.options.find((o) => scopeWord(o.scope) === sr.scope)?.label;
const scopeLabel = (sr: ReturnType<typeof rig>["sr"]): string | null => (sr.open ? chosen(sr) ?? null : null);
test("⌃⌘K opens the row on the entry's own scope, again widens it, again closes it on Everything: a journal day and a commonplace through Journal and Commonplaces, a book straight to Everything", () => {
  const cases: [{ date: string; tag: string | null }, string[]][] = [
    [{ date: "bookshelf", tag: "Milton, John/Paradise Lost" }, ["Everything"]],
    [{ date: "commonplace", tag: "Links" }, ["Journal and Commonplaces", "Everything"]],
    [{ date: "2026-11-24", tag: null }, ["Journal and Commonplaces", "Everything"]],
  ];
  for (const [at, widening] of cases) {
    const { sr, row } = rig({ at });
    const seen: (string | null)[] = [];
    for (let i = 0; i < widening.length + 2; i++) { row.press(); seen.push(scopeLabel(sr)); }
    expect(seen[0], at.date).not.toBe("Everything");
    expect(seen.slice(1), at.date).toEqual([...widening, null]);
  }
});

test("⌃⌘K widening keeps the query and answers it again over Everything", async () => {
  const { sr, row } = await asked("Maecenas");
  const own = sr.list.rows.length;
  for (const _ of [1, 2]) row.press();
  await vi.advanceTimersByTimeAsync(0);
  expect([own, scopeLabel(sr), sr.query, sr.answered, sr.list.rows.map((r) => r.result.tag)]).toEqual([0, "Everything", "Maecenas", "Maecenas", ["Horace"]]);
});

test("⌃⌘K reads the scope as it stands: Everything picked by hand closes the row, Journal picked by hand widens it to Journal and Commonplaces", () => {
  const after = ["Everything", "Journal"].map((label) => {
    const { sr, row, pick } = rig();
    row.press();
    pick(label);
    row.press();
    return scopeLabel(sr);
  });
  expect(after).toEqual([null, "Journal and Commonplaces"]);
});

test("an index that could not be built says so on its progress line; the next search builds it and is answered", async () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  const { sr, row, said } = await asked("outside", { broken: (index) => { const step = index.step.bind(index); let n = 0; index.step = (d) => { if (n++ === 0) throw new Error("the order could not be read"); return step(d); }; } });
  expect([sr.answered, said]).toEqual([null, ["couldn’t build the search index — Error: the order could not be read"]]);
  row.query("outside");
  await vi.advanceTimersByTimeAsync(200);
  expect([sr.answered, sr.list.rows.length]).toEqual(["outside", 1]);
  quiet.mockRestore();
});

test("the page opens from the row, in this tab or a new one, at an address carrying the query and the scope; with no query it does not", async () => {
  const { row, went, tabs } = await asked("outside");
  row.openPage(false);
  row.openPage(true);
  expect([went, tabs]).toEqual([[searchPageHash("outside", "commonplace/Links")], [searchPageHash("outside", "commonplace/Links")]]);
  row.query(" ");
  row.openPage(true);
  expect(tabs.length).toBe(1);
});

test("the page's address shows its rows on the page, the row open on its query and scope, the keys in its box, opened from the row or afresh; an entry's address leaves it", async () => {
  const { sr, focused, at } = await asked("outside");
  const before = focused.length;
  at({ q: "outside", scope: "everything" });
  await vi.advanceTimersByTimeAsync(0);
  expect(focused.length).toBe(before + 1);
  expect([sr.open, sr.query, chosen(sr), sr.answered, sr.list.rows.map((r) => r.result.tag)]).toEqual([true, "outside", "Everything", "outside", ["Links"]]);
  at(null);
  expect(sr.open).toBe(false);
});

test("on the page, the address follows what is answered: the scope it was read as, what is typed and the scope picked, in place", async () => {
  const { row, replaced, at } = rig();
  at({ q: "outside", scope: "bookshelf/Gone" });
  await vi.advanceTimersByTimeAsync(0);
  row.query("maecenas");
  await vi.advanceTimersByTimeAsync(150);
  row.scope(2);
  expect(replaced).toEqual([searchPageHash("outside", "everything"), searchPageHash("maecenas", "everything"), searchPageHash("maecenas", "journal")]);
});

test("on the page Enter follows the active row here, and with ⌘ or ⌃⌘ opens it in a new tab; in the results list every Enter follows it", async () => {
  const { row, went, tabs, jumped, at } = await asked("outside");
  row.enter(true);
  expect([jumped, tabs]).toEqual([["commonplace/Links"], []]);
  at({ q: "outside", scope: "everything" });
  row.enter(false);
  row.enter(true);
  const link = entryHash("commonplace", "Links", { q: "outside", nth: 0 });
  expect([went, tabs]).toEqual([[link], [link]]);
});

test("on the page the row stays open, its query and scope the page's: Escape, a click outside and ⌃⌘K on Everything leave it so", async () => {
  const { sr, row, at } = rig();
  at({ q: "outside", scope: "everything" });
  row.toggle(false);
  const afterEscape = sr.open;
  row.press();
  expect([afterEscape, sr.open, chosen(sr)]).toEqual([true, true, "Everything"]);
});

test("a query of three words or more is answered by its exact rows, then its close ones, linked to their own words; one of fewer, by its exact rows alone", async () => {
  const horace = { at: { date: "commonplace", tag: "Horace" } };
  const { sr } = await asked("Maecenas, atavis edite regibus", horace);
  expect([sr.answered, sr.close, sr.list.count]).toEqual(["Maecenas, atavis edite regibus", "pending", "No exact matches · close matches still to come"]);
  await vi.advanceTimersByTimeAsync(1);
  expect([sr.close, sr.list.count, sr.list.rows.map((r) => [r.result.tag, r.result.q, r.close])]).toEqual(["answered", "No exact matches · 1 close match", [["Horace", "Maecenas atavis edite regibus", true]]]);
  const two = await asked("Maecenas atavis", horace);
  await vi.advanceTimersByTimeAsync(1);
  expect([two.sr.close, two.sr.list.count, two.sr.list.rows.map((r) => [r.result.q, r.close])]).toEqual(["unasked", "1 match", [["Maecenas atavis", false]]]);
});

test("close rows answer only the query they were asked for", async () => {
  const { sr, row } = await asked("Maecenas, atavis edite regibus");
  row.query("a link to Horace");
  await vi.advanceTimersByTimeAsync(1);
  expect([sr.answered, sr.close]).toEqual([null, "pending"]);
  await vi.advanceTimersByTimeAsync(150);
  expect([sr.answered, sr.close, sr.list.rows.map((r) => [r.result.tag, r.close])]).toEqual(["a link to Horace", "answered", [["Links", false]]]);
});

test("close rows answer only the scope they were asked under", async () => {
  const { sr, pick } = await asked("Maecenas, atavis edite regibus", { at: { date: "commonplace", tag: "Horace" } });
  pick("Links");
  await vi.advanceTimersByTimeAsync(1);
  expect([chosen(sr), sr.close, sr.list.rows.length]).toEqual(["Links", "answered", 0]);
});

test("a page opened before the load ends keeps its address's scope, found once the load has listed it", async () => {
  const { sr, layer, row, replaced, at } = rig({ warmed: false });
  at({ q: "Maecenas", scope: "bookshelf/Horace" });
  layer.cache["bookshelf/Horace/Odes"] = "# Odes\n\nMaecenas atavis edite regibus.\n";
  layer.warmed = true;
  row.reanswer();
  await vi.advanceTimersByTimeAsync(0);
  expect([chosen(sr), sr.answered, replaced]).toEqual(["Horace", "Maecenas", [searchPageHash("Maecenas", "bookshelf/Horace")]]);
});

test("the scope chosen stands while the scopes are listed again: a load's reanswer keeps it", async () => {
  const { sr, row, pick } = await asked("outside");
  pick("Horace");
  row.reanswer();
  expect(chosen(sr)).toBe("Horace");
});

test("on the page, an exact row found by its word-edge markers links to the words as the page has them", async () => {
  const { sr, at } = rig();
  at({ q: "_atavis_", scope: "everything" });
  await vi.advanceTimersByTimeAsync(0);
  expect(sr.list.rows.map((r) => [r.result.tag, r.result.q, r.result.nth])).toEqual([["Horace", "atavis", 0]]);
});

test("a results page asks for its answer; one handed over is drawn at once, before the store is read, and stands until the query or the scope moves", async () => {
  const { sr, layer, row, at, asks } = rig({ warmed: false });
  at({ q: "outside", scope: "everything" });
  const handed = await handedOver("outside");
  handed.options = [...handed.options, { ...handed.options[0], label: "listed only by the giving tab" }];
  expect(asks.map((a) => a.page)).toEqual([{ q: "outside", scope: "everything" }]);
  asks[0].got(handed);
  expect([sr.answered, sr.list.rows.map((r) => r.result.tag), sr.options.map((o) => o.label)]).toEqual(["outside", ["Links"], handed.options.map((o) => o.label)]);
  layer.warmed = true;
  row.reanswer();
  await vi.advanceTimersByTimeAsync(0);
  expect([sr.answered, sr.list.rows.map((r) => r.result.tag)]).toEqual(["outside", ["Links"]]);
  row.query("Maecenas");
  await vi.advanceTimersByTimeAsync(150);
  expect([sr.answered, sr.list.rows.map((r) => r.result.tag)]).toEqual(["Maecenas", ["Horace"]]);
});

test("a tab hands over only the answer it holds for that query and scope, its close matches settled", async () => {
  const { row } = await asked("outside", { at: { date: "commonplace", tag: "Horace" } });
  row.scope(0);
  await vi.advanceTimersByTimeAsync(0);
  expect(row.handOver("outside", "everything")?.list.rows.map((r) => r.result.tag)).toEqual(["Links"]);
  expect([row.handOver("outside", "journal"), row.handOver("inside", "everything")]).toEqual([null, null]);
  const close = await asked("Maecenas, atavis edite regibus", { at: { date: "commonplace", tag: "Horace" } });
  expect([close.sr.close, close.row.handOver("Maecenas, atavis edite regibus", "commonplace/Horace")]).toEqual(["pending", null]);
});

test("leaving an entry leaves no search behind: no query, rows or answer, and nothing owed lands later", async () => {
  const { sr, row } = await asked("Maecenas, atavis edite regibus", { at: { date: "commonplace", tag: "Horace" } });
  row.query("Maecenas");
  row.left();
  await vi.advanceTimersByTimeAsync(1000);
  expect([sr.query, sr.list.rows.length, sr.answered, sr.close]).toEqual(["", 0, null, "unasked"]);
});

test("a handed answer stands once the tab can answer for itself: its rows, the row a reader walked to and its close matches stay", async () => {
  const { sr, layer, row, at, asks } = rig({ warmed: false });
  at({ q: "a", scope: "everything" });
  const handed = await handedOver("a");
  asks[0].got(handed);
  row.walk(1);
  layer.warmed = true;
  row.reanswer();
  await vi.advanceTimersByTimeAsync(1000);
  expect([sr.answered, sr.list.rows.map((r) => r.result.tag), sr.list.active, sr.close]).toEqual(["a", handed.list.rows.map((r) => r.result.tag), 1, handed.close]);
});

test("scopes handed over stand only while the store is unread; a tab that has read it keeps its own", async () => {
  const handed = await handedOver("outside");
  const { sr, at, asks } = rig();
  at({ q: "outside", scope: "everything" });
  const own = sr.options.map((o) => o.label);
  asks[0]?.got({ ...handed, options: [...handed.options, { ...handed.options[0], label: "listed only by the giving tab" }] });
  await vi.advanceTimersByTimeAsync(1000);
  expect([asks.length, sr.options.map((o) => o.label), sr.answered]).toEqual([1, own, "outside"]);
});
