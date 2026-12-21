import { test, expect, vi, beforeEach } from "vitest";
import { searchActs } from "./searchActs.ts";
import { searchPageHash } from "../store/nav.ts";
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

beforeEach(() => {
  vi.useFakeTimers();
  return () => { vi.useRealTimers(); };
});

const atOnce = { now: () => 0, idle: (run: () => void) => { setTimeout(run, 0); }, soon: (run: () => void) => { setTimeout(run, 0); } };
function rig(o: { warmed?: boolean; at?: { date: string; tag: string | null }; broken?(index: SearchIndex): void; address?: () => string } = {}) {
  const cache: Record<string, string> = { "commonplace/Links": "A link to [Horace](#commonplace/Horace) and one [outside](https://example.org/).\n", "commonplace/Horace": "Maecenas atavis edite regibus.\n" };
  const sr = screenState(5).search;
  const layer = { cache, warmed: o.warmed ?? true, storeReadFailed: false };
  const words = searchIndex(cache, (md) => flattenDocText(parseMarkdown(md)), () => 0), said: string[] = [];
  const went: string[] = [], tabs: string[] = [], replaced: string[] = [], jumped: string[] = [], focused: number[] = [];
  o.broken?.(words);
  const rows = () => words.rows();
  const row = searchActs({
    near: nearBuild(rows, atOnce, () => 0),
    sr, layer, journal: journalOf(cache), opened() {}, focusRow: () => focused.push(1),
    openTab: (href) => tabs.push(href), replaceHash: (hash) => replaced.push(hash),
    address: o.address ?? (() => replaced.at(-1) ?? searchPageHash("x", "everything")),
    index: indexBuild({ index: words, keeper: memIndexKeeper(), schedule: atOnce, onHidden() {} }),
    session: { current: o.at ?? { date: "commonplace", tag: "Links" }, save: { flush: () => Promise.resolve(true) }, focusText() {}, jump: (date: string, tag: string | null) => jumped.push(date + "/" + tag), goto: (hash: string) => went.push(hash) } as never,
    alerts: { progress: () => ({ step() {}, ok: (t: Said) => said.push(alertWords(t)), fail: (t: Said) => said.push(alertWords(t)), cancel() {} }), state: { busy: false } } as never,
  });
  return { sr, layer, row, said, went, tabs, replaced, jumped, focused };
}

async function asked(q: string, o: Parameters<typeof rig>[0] = {}) {
  const r = rig(o);
  r.row.toggle(true);
  r.row.query(q);
  const pending = r.sr.answered;
  await vi.advanceTimersByTimeAsync(150);
  return { ...r, pending };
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

const scopeLabel = (sr: ReturnType<typeof rig>["sr"]): string | null => (sr.open ? sr.options[sr.scopeAt]?.label ?? null : null);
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
  const { sr, row } = rig();
  row.press();
  row.query("Maecenas");
  await vi.advanceTimersByTimeAsync(150);
  expect(sr.list.rows.map((r) => r.result.tag)).toEqual([]);
  row.press();
  row.press();
  await vi.advanceTimersByTimeAsync(0);
  expect([scopeLabel(sr), sr.query, sr.answered, sr.list.rows.map((r) => r.result.tag)]).toEqual(["Everything", "Maecenas", "Maecenas", ["Horace"]]);
});

test("⌃⌘K reads the scope as it stands: Everything picked by hand closes the row, Journal picked by hand widens it to Journal and Commonplaces", () => {
  const { sr, row } = rig();
  row.press();
  row.scope(sr.options.findIndex((o) => o.label === "Everything"));
  row.press();
  expect(sr.open).toBe(false);
  row.press();
  row.scope(sr.options.findIndex((o) => o.label === "Journal"));
  row.press();
  expect(scopeLabel(sr)).toBe("Journal and Commonplaces");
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
  const { sr, row, focused } = await asked("outside");
  const before = focused.length;
  row.showPage({ q: "outside", scope: "everything" });
  await vi.advanceTimersByTimeAsync(0);
  expect(focused.length).toBe(before + 1);
  expect([sr.page, sr.open, sr.query, sr.options[sr.scopeAt].label, sr.answered, sr.list.rows.map((r) => r.result.tag)]).toEqual([true, true, "outside", "Everything", "outside", ["Links"]]);
  row.showPage(null);
  expect([sr.page, sr.open]).toEqual([false, false]);
});

test("on the page, the address follows what is answered: the scope it was read as, what is typed and the scope picked, in place", async () => {
  const { row, replaced } = rig();
  row.showPage({ q: "outside", scope: "bookshelf/Gone" });
  await vi.advanceTimersByTimeAsync(0);
  row.query("maecenas");
  await vi.advanceTimersByTimeAsync(150);
  row.scope(2);
  expect(replaced).toEqual([searchPageHash("outside", "everything"), searchPageHash("maecenas", "everything"), searchPageHash("maecenas", "journal")]);
});

test("on the page Enter follows the active row here, and with ⌘ or ⌃⌘ opens it in a new tab; in the results list every Enter follows it", async () => {
  const { row, went, tabs, jumped } = await asked("outside");
  row.enter(true);
  expect([jumped, tabs]).toEqual([["commonplace/Links"], []]);
  row.showPage({ q: "outside", scope: "everything" });
  row.enter(false);
  row.enter(true);
  const at = entryHash("commonplace", "Links", { q: "outside", nth: 0 });
  expect([went, tabs]).toEqual([[at], [at]]);
});

test("on the page the row stays open, its query and scope the page's: Escape, a click outside and ⌃⌘K on Everything leave it so", async () => {
  const { sr, row } = rig();
  row.showPage({ q: "outside", scope: "everything" });
  row.toggle(false);
  const afterEscape = sr.open;
  row.press();
  expect([afterEscape, sr.page, sr.open, sr.options[sr.scopeAt].label]).toEqual([true, true, true, "Everything"]);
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
  const { sr, row } = await asked("Maecenas, atavis edite regibus", { at: { date: "commonplace", tag: "Horace" } });
  row.scope(sr.options.findIndex((o) => o.label === "Links"));
  await vi.advanceTimersByTimeAsync(1);
  expect([sr.options[sr.scopeAt].label, sr.close, sr.list.rows.length]).toEqual(["Links", "answered", 0]);
});

test("a page opened before the load ends keeps its address's scope, found once the load has listed it", async () => {
  const { sr, layer, row, replaced } = rig({ warmed: false });
  row.showPage({ q: "Maecenas", scope: "bookshelf/Horace" });
  layer.cache["bookshelf/Horace/Odes"] = "# Odes\n\nMaecenas atavis edite regibus.\n";
  layer.warmed = true;
  row.reanswer();
  await vi.advanceTimersByTimeAsync(0);
  expect([sr.options[sr.scopeAt].label, sr.answered, replaced]).toEqual(["Horace", "Maecenas", [searchPageHash("Maecenas", "bookshelf/Horace")]]);
});

test("a page's address is rewritten only while it is still the page's: a result followed meanwhile keeps its own", async () => {
  const { row, replaced } = rig({ address: () => entryHash("commonplace", "Horace") });
  row.showPage({ q: "Maecenas", scope: "everything" });
  await vi.advanceTimersByTimeAsync(0);
  expect(replaced).toEqual([]);
});

test("on the page, an exact row found by its word-edge markers links to the words as the page has them", async () => {
  const { sr, row } = rig();
  row.showPage({ q: "_atavis_", scope: "everything" });
  await vi.advanceTimersByTimeAsync(0);
  expect(sr.list.rows.map((r) => [r.result.tag, r.result.q, r.result.nth])).toEqual([["Horace", "atavis", 0]]);
});
