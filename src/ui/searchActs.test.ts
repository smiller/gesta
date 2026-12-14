import { test, expect, vi, beforeEach } from "vitest";
import { searchActs } from "./searchActs.ts";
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
function rig(o: { warmed?: boolean; at?: { date: string; tag: string | null }; broken?(index: SearchIndex): void } = {}) {
  const cache = { "commonplace/Links": "A link to [Horace](#commonplace/Horace) and one [outside](https://example.org/).\n", "commonplace/Horace": "Maecenas atavis edite regibus.\n" };
  const sr = screenState(5).search;
  const layer = { cache, warmed: o.warmed ?? true, storeReadFailed: false };
  const words = searchIndex(cache, (md) => flattenDocText(parseMarkdown(md)), () => 0), said: string[] = [];
  o.broken?.(words);
  const row = searchActs({
    sr, layer, journal: journalOf(cache), opened() {}, focusRow() {},
    index: indexBuild({ index: words, keeper: memIndexKeeper(), schedule: atOnce, onHidden() {} }),
    session: { current: o.at ?? { date: "commonplace", tag: "Links" }, save: { flush: () => Promise.resolve(true) }, focusText() {}, jump() {} } as never,
    alerts: { progress: () => ({ step() {}, ok: (t: Said) => said.push(alertWords(t)), fail: (t: Said) => said.push(alertWords(t)), cancel() {} }), state: { busy: false } } as never,
  });
  return { sr, layer, row, said };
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
