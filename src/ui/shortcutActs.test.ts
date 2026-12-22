import { test, expect, vi, beforeEach } from "vitest";
import { shortcutActs } from "./shortcutActs.ts";
import { screenState } from "./screen.svelte.ts";

beforeEach(() => {
  vi.useFakeTimers();
  return () => { vi.useRealTimers(); };
});

const TABLE = "sig: Sean Miller\nmd: markdown";
/* one browser's storage under any number of tabs */
function browser(text: string | null) {
  const b = {
    text, unreadable: false, failing: null as Error | null,
    storage: () => {
      if (b.unreadable) throw new Error("refused");
      return { getItem: () => b.text, setItem: (_: string, v: string) => { if (b.failing) throw b.failing; b.text = v; } };
    },
  };
  return b;
}
function tab(b: ReturnType<typeof browser>, at = { caret: true, takes: true }) {
  const sc = screenState(5).shortcuts, said: string[] = [], did: string[] = [];
  const panel = shortcutActs({
    sc, storage: b.storage,
    session: { insertText: (t: string) => { did.push("insert " + t); return at.takes; }, focusText: () => { did.push("focus text"); } } as never,
    raise: ((w: string) => { said.push(w); }) as never,
    error: { raise: ((w: string) => { said.push(w); }) as never, resolve: () => { said.push("resolved"); } },
    overlay: { open: () => { did.push("opening"); } }, show: () => { did.push("shown"); },
    closeOpened: () => { did.push("closed"); }, focusPanel: () => { did.push("focus panel"); }, caretInEntry: () => at.caret,
  });
  return { sc, panel, said, did, at, codes: () => sc.rows.map((r) => r.code) };
}

test("opening lists the stored table from its first row, the box empty and focused, the edit box shut", () => {
  const { sc, panel, did, codes } = tab(browser(TABLE));
  sc.query = "zz"; sc.editing = true;
  panel.open();
  vi.runAllTimers();
  expect([codes(), sc.query, sc.active, sc.empty, sc.editing, did]).toEqual([["sig", "md"], "", 0, "", false, ["opening", "shown", "focus panel"]]);
});
test("an empty table, or none yet, says so and opens the edit box", () => {
  for (const text of [null, "", "# only a comment"]) {
    const { sc, panel, codes } = tab(browser(text));
    panel.open();
    expect([codes(), sc.empty, sc.editing, sc.draft]).toEqual([[], "No shortcuts yet — add some below.", true, text ?? ""]);
  }
});
test("a table saved in another tab is listed at the next opening", () => {
  const b = browser(TABLE), one = tab(b), two = tab(b);
  one.panel.open();
  two.panel.open(); two.panel.edit(); two.panel.draft(TABLE + "\nht: hypertext"); two.panel.save();
  one.panel.open();
  expect(one.codes()).toEqual(["sig", "md", "ht"]);
});
test("a table that cannot be read leaves what was listed, and is said by a tab that never read one; the edit box opens on neither", () => {
  const b = browser(TABLE), listed = tab(b), never = tab(b);
  listed.panel.open();
  b.unreadable = true;
  for (const t of [listed, never]) t.panel.open();
  expect([listed.codes(), listed.sc.empty, never.codes(), never.sc.empty]).toEqual([["sig", "md"], "", [], "Shortcuts could not be read — reload."]);
  for (const t of [listed, never]) { t.panel.edit(); expect([t.sc.editing, t.said]).toEqual([false, ["shortcutsUnread"]]); }
  b.unreadable = false;
  never.panel.edit();
  expect([never.sc.editing, never.sc.draft]).toEqual([true, TABLE]);
});
test("lines typed and not saved stand over a closing and an opening; saved, the edit box reads the stored table again", () => {
  const b = browser(TABLE), { sc, panel } = tab(b);
  panel.open(); panel.edit(); panel.draft("half: typed");
  panel.open(); panel.edit();
  expect(sc.draft).toBe("half: typed");
  panel.save(); panel.edit();
  b.text = TABLE;
  panel.edit();
  expect(sc.draft).toBe(TABLE);
});
test("a save keeps what another tab saved since the edit box was filled, and says so; a save after it says nothing of it", () => {
  const b = browser(TABLE), one = tab(b), two = tab(b);
  one.panel.open(); one.panel.edit(); one.panel.draft(TABLE + "\nte: Tennyson");
  two.panel.open(); two.panel.edit(); two.panel.draft("ke: Keats\n" + TABLE); two.panel.save();
  one.panel.open(); one.panel.edit(); one.panel.save();
  const both = "ke: Keats\n" + TABLE + "\nte: Tennyson";
  expect([b.text, one.sc.draft, one.codes()]).toEqual([both, both, ["ke", "sig", "md", "te"]]);
  one.panel.draft(both + "\nvi: Virgil"); one.panel.save();
  expect([b.text, one.said]).toEqual([both + "\nvi: Virgil", ["resolved", "shortcutsSavedCombined", "resolved", "shortcutsSaved"]]);
  /* the same line added in both tabs is nothing brought in */
  one.panel.draft("a: 1"); b.text = "a: 1"; one.panel.save();
  expect([b.text, one.said.at(-1)]).toEqual(["a: 1", "shortcutsSaved"]);
  /* filled and left as it was, a save is still not the older table's */
  two.panel.edit(); two.panel.edit(); b.text = "one: 1"; two.panel.save();
  expect(b.text).toBe("one: 1");
});
test("a save lists what it stored and ends the last one's error; one that fails says so, the storage full only when it is, and keeps the lines and the list", () => {
  const b = browser(TABLE), { sc, panel, said, codes } = tab(b);
  panel.open(); panel.edit(); panel.draft("new: one");
  for (const [failing, id] of [[new DOMException("full", "QuotaExceededError"), "shortcutsNotSavedFull"], [new DOMException("blocked", "SecurityError"), "shortcutsNotSaved"]] as const) {
    b.failing = failing;
    panel.save();
    expect([said.splice(0), codes(), sc.draft, b.text]).toEqual([[id], ["sig", "md"], "new: one", TABLE]);
  }
  b.failing = null;
  panel.save();
  expect([said, codes(), b.text]).toEqual([["resolved", "shortcutsSaved"], ["new"], "new: one"]);
});
test("a code typed narrows the rows from the first again; the arrows walk them, and Enter or a row inserts one", () => {
  const { sc, panel, did, said, codes } = tab(browser("ma: 1\nmb: 2\nx: 3"));
  panel.open(); panel.walk(1);
  expect(sc.active).toBe(1);
  panel.query("m");
  expect([codes(), sc.active]).toEqual([["ma", "mb"], 0]);
  did.length = 0;
  panel.walk(1); panel.enter(); panel.pick(0); panel.pick(9);
  expect(did).toEqual(["closed", "insert 2", "closed", "insert 1"]);
  panel.query("zz"); panel.enter();
  expect([sc.empty, said]).toEqual(["No matches.", ["noShortcut"]]);
});
test("a shortcut goes in only where the panel opened with the cursor in the entry, and says why where it cannot", () => {
  const t = tab(browser(TABLE), { caret: false, takes: true });
  t.panel.open(); t.at.caret = true; t.did.length = 0;
  t.panel.enter();
  expect([t.did.splice(0), t.said.splice(0)]).toEqual([["closed", "focus text"], ["placeCursor"]]);
  t.panel.open(); t.at.takes = false; t.did.length = 0;
  t.panel.enter();
  expect([t.did, t.said]).toEqual([["closed", "insert Sean Miller", "focus text"], ["placeCursor"]]);
});
test("Escape closes the panel and gives the keys back to the text", () => {
  const { panel, did } = tab(browser(TABLE));
  panel.escape();
  expect(did).toEqual(["closed", "focus text"]);
});
