import type { Session } from "../session.ts";
import type { Screen } from "./screen.svelte.ts";
import type { ErrorOwner, Raise } from "../model/alertText.ts";
import { combinedLines } from "../store/mergeLines.ts";
import { parseShortcuts, filterShortcuts, type Shortcut } from "../store/shortcuts.ts";
import { isQuota, readRaw } from "../store/local.ts";
import { NS } from "../store/keys.ts";
import { stepped } from "./pickKeys.ts";

export interface ShortcutPanelDeps {
  sc: Screen["shortcuts"];
  session: Pick<Session, "insertText" | "focusText">;
  /* why an act did nothing, or that a save landed */
  raise: Raise;
  /* "shortcuts not saved", until a save lands */
  error: ErrorOwner;
  overlay: { open(opening: "shortcuts"): void };
  show(): void;
  closeOpened(): void;
  focusPanel(): void;
  caretInEntry(): boolean;
  storage?: () => Pick<Storage, "getItem" | "setItem">;
}
export interface ShortcutPanel { open(): void; query(q: string): void; pick(i: number): void; walk(d: 1 | -1): void; enter(): void; edit(): void; draft(v: string): void; save(): void; escape(): void }

/* ONE localStorage key, the lines as typed: device-local, in no backup */
const KEY = NS + "shortcuts";
export function shortcutActs(d: ShortcutPanelDeps): ShortcutPanel {
  const { sc, session, raise, error, overlay, show, closeOpened, focusPanel, caretInEntry, storage = () => localStorage } = d;
  let table: Shortcut[] = [], unread = false, cardCaret = false;
  /* the stored text the lines in the edit box were begun from */
  let base = "";
  /* read at each opening, another tab may have saved since (pin:
     shortcutActs.test › a table saved in another tab); one that cannot be read
     is not an empty one (pin: shortcutActs.test › a table that cannot be read) */
  const read = (): void => {
    const kept = readRaw(KEY, storage);
    unread = kept === undefined;
    if (kept !== undefined) table = parseShortcuts(kept);
  };
  /* the stored lines are taken only as the box opens with nothing typed in it,
     or lines not yet saved would go (pin: shortcutActs.test › lines typed and
     not saved); opened empty on a table that could not be read, its Save would
     replace that table (pin: shortcutActs.test › a table that cannot be read) */
  const openEditor = (): void => {
    if (!sc.dirty) {
      const kept = readRaw(KEY, storage);
      if (kept === undefined) { raise("shortcutsUnread"); return; }
      sc.draft = base = kept ?? "";
    }
    sc.editing = true;
  };
  const withSavedElsewhere = (): string => {
    const kept = readRaw(KEY, storage), there = kept === undefined ? base : kept ?? "";
    return there === base ? sc.draft : combinedLines({ base, here: sc.draft, there });
  };
  const nothingListed = (): void => {
    sc.empty = unread ? "Shortcuts could not be read — reload." : "No shortcuts yet — add some above.";
    if (!unread && !sc.editing) openEditor();
  };
  const render = (): void => {
    sc.rows = filterShortcuts(table, sc.query);
    sc.active = 0;
    if (!table.length) nothingListed();
    else sc.empty = sc.rows.length ? "" : "No matches.";
  };
  const insert = (row: Shortcut): void => {
    closeOpened();
    if (!cardCaret || !session.insertText(row.expansion)) { raise("placeCursor"); session.focusText(); }
  };
  return {
    open() {
      cardCaret = caretInEntry();
      overlay.open("shortcuts");
      read();
      sc.query = "";
      sc.editing = false;
      render();
      show();
      setTimeout(focusPanel, 0);
    },
    query(q) { sc.query = q; render(); },
    walk(by) { sc.active = stepped(sc.active, by, sc.rows.length); },
    enter() { const row = sc.rows[sc.active]; if (row) insert(row); else raise("noShortcut"); },
    pick(i) { const row = sc.rows[i]; if (row) insert(row); },
    edit() { if (sc.editing) sc.editing = false; else openEditor(); },
    draft(v) { sc.draft = v; sc.dirty = true; },
    /* another tab may have saved since the box was filled: written as typed,
       the lines saved there went, unsaid (pin: shortcutActs.test › a save
       keeps what another tab saved) */
    save() {
      const text = withSavedElsewhere(), combined = text !== sc.draft;
      try { storage().setItem(KEY, text); }
      catch (e) { error.raise(isQuota(e) ? "shortcutsNotSavedFull" : "shortcutsNotSaved", { caught: e }); return; }
      error.resolve();
      table = parseShortcuts(text);
      sc.draft = base = text;
      unread = false;
      sc.dirty = false;
      render();
      raise(combined ? "shortcutsSavedCombined" : "shortcutsSaved");
    },
    escape() { closeOpened(); session.focusText(); },
  };
}
