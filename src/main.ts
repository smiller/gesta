/* `?store=write` writes one probe row; `?corner=pill` draws the paused
   pill; `?warm=slow` holds the warm two seconds. */
import "./editor/editor.css";
import "./ui/ui.css";
import { mount, flushSync } from "svelte";
import { idbEntryStore, idbImageStore, idbBackupStore, memEntryStore, dexieKeyedStore, type ImageStore } from "./store/store.ts";
import { readBundle, bundleImages, bundleKeeper, heldLabel, READER_DB, READER_STORE, type BundleRow } from "./store/bundle.ts";
import { backupRunner } from "./store/backup.ts";
import { entryLayer } from "./store/entries.ts";
import type { Dir } from "./store/fsa.ts";
import { failWhy, errText } from "./store/files.ts";
import { said } from "./model/alertText.ts";
import { startSession } from "./session.ts";
import { readRaw, writeRaw, stored } from "./store/local.ts";
import { alertLog, carryLog, chordName, clickName, parseLog, type AlertEntry } from "./ui/alertLog.ts";
import { placeArea } from "./ui/alertArea.ts";
import { landingActs, windowPage, windowHand } from "./ui/landingActs.ts";
import { conventionsOf } from "./store/conventions.ts";
import { bookmarkStore } from "./store/bookmarkStore.ts";
import { alertLedger } from "./ui/alertLedger.svelte.ts";
import { copyText } from "./ui/clipboard.ts";
import { screenState } from "./ui/screen.svelte.ts";
import { loadErrors, refuseCold } from "./ui/journalLoad.ts";
import { mastheadModel, searchPageMasthead } from "./ui/mastheadModel.ts";
import { lifecycle } from "./ui/lifecycle.ts";
import { keptState } from "./ui/keptState.ts";
import { overlays } from "./ui/overlays.ts";
import { bookmarkActs, type BookmarkPanel } from "./ui/bookmarkActs.ts";
import { replaceActs, type ReplaceToolbar } from "./ui/replaceActs.ts";
import { copyButton } from "./ui/copyButtonActs.ts";
import { gotoToolbarActs, type GotoToolbar } from "./ui/gotoToolbarActs.ts";
import { folderActs } from "./ui/folderActs.ts";
import { searchActs, type SearchRow } from "./ui/searchActs.ts";
import { indexBuild, pageSchedule } from "./store/indexBuild.ts";
import { nearBuild } from "./store/nearBuild.ts";
import { searchIndex } from "./store/searchIndex.ts";
import { dexieIndexKeeper } from "./store/indexStore.ts";
import { parseMarkdown } from "./model/parse.ts";
import { flattenDocText } from "./model/flatten.ts";
import { gotoRowActs, type GotoRow } from "./ui/gotoRowActs.ts";
import { listenHeldKeys, plainChord } from "./ui/heldKeys.ts";
import { pictureMoves, pictureBlob } from "./store/pictures.ts";
import { afterLoad } from "./store/toCommonplaces.ts";
import { formatToolbar } from "./ui/formatToolbarActs.ts";
import { backupsPanel } from "./ui/backupsPanelActs.ts";
import { openerActs, type Openers } from "./ui/openerActs.ts";
import { menuActs, type Menus } from "./ui/menuActs.ts";
import { stepped } from "./ui/pickKeys.ts";
import { menuArea, browserLayout, provideMenuArea } from "./editor/menuArea.ts";
import { writeCap } from "./editor/fit.ts";
import { chordAct, type ChordAct } from "./ui/chords.ts";
import { isMenu, jRound, reasonOpened, type CloseReason, type MenuName, type Opened } from "./ui/menuModel.ts";
import { NS, asAddress } from "./store/keys.ts";
import { answerHandoff } from "./ui/answerHandoff.ts";
import { parseShortcuts, filterShortcuts, type Shortcut } from "./store/shortcuts.ts";
import { nsOf } from "./store/keys.ts";
import { journalOf } from "./store/headings.ts";
import { todayKey, entryKey, entryHash } from "./store/keys.ts";
import { hashParts } from "./store/nav.ts";
import Alerts from "./ui/Alerts.svelte";
import Masthead from "./ui/Masthead.svelte";
import ResultsPage from "./ui/ResultsPage.svelte";
import FormatToolbar from "./ui/FormatToolbar.svelte";
import CopyButton from "./ui/CopyButton.svelte";
import icon from "./favicon.ico?inline";
import { publish, current } from "./published.ts";
import { htmlView } from "./editor/surface.ts";

/* the read-only build (`vite build --mode reader`): the entries a picked
   bundle holds, every one locked */
const READER = import.meta.env.MODE === "reader";
/* a gutter whose numbers the Line numbering row sets: not one a page's own numbered blocks draw */
const offersInterval = (dom: HTMLElement): boolean => dom.classList.contains("versepage") && !dom.classList.contains("ownnumbers");
if (READER) document.title = "Gesta reader";
const mountEl = document.getElementById("editor") as HTMLElement;
const stage = (s: string): void => { publish("probe", current("probe") + s + ";"); };
const q = new URLSearchParams(location.search);
/* ms before a store that has not answered is said not to have loaded */
const LOAD_PATIENCE_MS = 8000;

/* the tab's icon, inlined: the page is one file (pin: alerts and surfaces ›
   the tab's icon) */
document.head.append(Object.assign(document.createElement("link"), { rel: "icon", href: icon }));
/* every error and warning, kept three months for later debugging, with
   a reader's last key chord or control clicked; read in the console as
   gesta.alerts(); the log kept under its key before is carried over first,
   and a storage that refuses leaves it where it is */
try { carryLog(localStorage, NS + "flashlog", NS + "alertlog"); } catch {}
const logged = alertLog(stored(NS + "alertlog", parseLog));
let lastAction = "none";
document.addEventListener("keydown", (e) => { lastAction = chordName(e) ?? lastAction; }, true);
document.addEventListener("click", (e) => { lastAction = clickName(e.target instanceof Element ? e.target : null) ?? lastAction; }, true);
const alerts = alertLedger(copyText, (kind, text) => logged.add({ page: current("entry") ?? "", action: lastAction, kind, text }));
(window as unknown as { gesta: object }).gesta = { alerts: (): AlertEntry[] => { const log = logged.entries(); console.table(log); return log; } };
const raise = alerts.raise;
/* the Line numbering choice is kept in this browser, out of the entries, so
   no backup carries it (pin: alerts and surfaces ›
   Line numbering kept across a reload) */
const LINES_KEY = NS + "lineinterval";
const keptInterval = parseInt(readRaw(LINES_KEY) ?? "", 10);
const screen = screenState(q.get("interval") !== null ? +q.get("interval")! : isNaN(keptInterval) || keptInterval < 0 ? 5 : keptInterval);
type WalkDir = "prev" | "next";
function keepPicked(file: File): void {
  const p = alerts.progress("keepingBackup");
  keptBundle!.keep(file).then(() => location.reload(), (err: unknown) => { console.error("the backup could not be kept", err); p.fail(said("couldntKeepBackup", { why: failWhy(err) }), errText(err)); });
}
/* every act the props and the keys reach, bound below as its factory is
   made: the props call through it, so each act is found when it is used,
   not when the props are handed over */
interface Acts {
  today(): void; walk(dir: WalkDir): void; export(): void; import(): void; backups(): void; resume(): void; sweep(): void;
  interval(n: number): void; opener: Openers["opener"]; newRoot(ns: MenuName): void; shelves(): void;
  create(): void; rename(): void; delete(): void;
  goto: Pick<GotoRow, "toggle" | "enter" | "pick" | "title">;
  formatToolbar(act: string): void; copyBlock(): void; lines(open: boolean): void;
  shortcuts: { query(q: string): void; pick(i: number): void; walk(d: 1 | -1): void; enter(): void; edit(): void; draft(v: string): void; save(): void; escape(): void };
  bookmarks: Pick<BookmarkPanel, "key" | "act" | "draft" | "commit">;
  gotoToolbar: GotoToolbar; replace: ReplaceToolbar; search: SearchRow; menus: Menus;
}
const acts = { shortcuts: {} } as Acts;
const closeOpened = (reason: CloseReason = "displaced"): void => { if (isMenu(screen.opened)) acts.menus.close(reason); else screen.opened = null; };
const overlay = overlays({
  opened: (by) => closeOpened(reasonOpened(by)),
  search: () => acts.search.toggle(false),
  goto: () => acts.goto.toggle(false),
  gotoToolbar: () => acts.gotoToolbar.dismiss(),
  gotoToolbarCaret: () => acts.gotoToolbar.close(),
  lines: () => { if (screen.linesOpen) acts.lines(false); },
  replace: () => acts.replace.closeOver(),
  replaceBack: () => acts.replace.close(),
});
if (!READER) {
  mount(FormatToolbar, { target: document.body, props: { toolbar: screen.formatToolbar, onAct: (act: string) => acts.formatToolbar(act) } });
  mount(CopyButton, { target: document.body, props: { copy: screen.copy, onCopy: () => acts.copyBlock() } });
}
const keptBundle = READER ? bundleKeeper(dexieKeyedStore<BundleRow>(READER_DB, READER_STORE, "k")) : null;
const masthead = mount(Masthead, { target: document.body, anchor: document.querySelector("main")!, props: {
  screen, onToday: () => acts.today(), onExport: () => acts.export(), onImport: () => acts.import(),
  /* the choice takes effect whether or not it could be kept: a failed
     write says so, and the select and the gutter agree */
  onInterval: (n: number) => {
    if (!writeRaw(LINES_KEY, String(n))) raise("lineNumbersNotSaved", { caught: null });
    screen.interval = n; acts.interval(n);
  },
  /* the row closed by its own label hands the keys back as ⌃⌘L does
     (pin: where the keys go › Line numbering closed by its label) */
  onLines: (open: boolean) => acts.lines(open),
  onOpener: (ns: Opened) => acts.opener(ns), onCloseOpened: closeOpened, onPanelEscape: () => { closeOpened(); session.focusText(); }, menus: {
    onKey: (e: KeyboardEvent) => acts.menus.key(e), onHover: (i: number) => acts.menus.hover(i), onChoose: (i: number) => acts.menus.choose(i),
    onClose: (reason: CloseReason) => acts.menus.close(reason), onMounted: (right: number) => acts.menus.mounted(right), items: (name: MenuName) => acts.menus.items(name),
  },
  onCreate: () => acts.create(), onRename: () => acts.rename(), onDelete: () => acts.delete(),
  /* a new pick is kept, then read as at any launch */
  reader: READER ? { onOpen: keepPicked, onWalk: (dir: WalkDir) => acts.walk(dir) } : null,
  goto: {
    onToggle: (open: boolean) => acts.goto.toggle(open), onPick: (level: number, value: string, ns?: string) => acts.goto.pick(level, value, ns),
    onTitle: { onQuery: (q: string) => acts.goto.title.query(q), onWalk: (dir: 1 | -1) => acts.goto.title.walk(dir), onEnter: () => acts.goto.title.enter(), onPick: (i: number) => acts.goto.title.pick(i), onHover: (i: number) => acts.goto.title.hover(i) },
  },
  gotoToolbar: { onInput: (kind: "line" | "page" | "stanza", v: string) => acts.gotoToolbar.input(kind, v), onEnter: (kind: "line" | "page" | "stanza", v: string, repeat: boolean) => acts.gotoToolbar.enter(kind, v, repeat), onClose: () => acts.gotoToolbar.close() },
  replace: { onFind: (v: string) => acts.replace.find(v), onWith: (v: string) => acts.replace.with(v), onNext: (back: boolean) => acts.replace.next(back), onOne: () => acts.replace.one(), onAll: () => acts.replace.all(), onClose: () => acts.replace.close() },
  shortcuts: { onQuery: (q: string) => acts.shortcuts.query(q), onPick: (i: number) => acts.shortcuts.pick(i), onWalk: (d: 1 | -1) => acts.shortcuts.walk(d), onEnter: () => acts.shortcuts.enter(), onEdit: () => acts.shortcuts.edit(), onDraft: (v: string) => acts.shortcuts.draft(v), onSave: () => acts.shortcuts.save(), onEscape: () => acts.shortcuts.escape() },
  backups: { onSetup: () => acts.backups(), onResume: () => acts.resume(), onSweep: () => acts.sweep(), onOpen: () => bkPanel.open(), onClose: () => bkPanel.close() },
  bookmarks: { onKey: (e: KeyboardEvent) => acts.bookmarks.key(e), onAct: (key: string, what: "jump" | "del" | "key" | "link") => acts.bookmarks.act(key, what), onDraft: (v: string) => acts.bookmarks.draft(v), onCommit: (v: string) => acts.bookmarks.commit(v) },
  search: {
    onToggle: (open: boolean) => acts.search.toggle(open), onQuery: (q: string) => acts.search.query(q), onScope: (at: number) => acts.search.scope(at),
    onWalk: (dir: 1 | -1) => acts.search.walk(dir), onEnter: (newTab: boolean) => acts.search.enter(newTab), onPick: (i: number) => acts.search.pick(i), onHover: (i: number) => acts.search.hover(i),
  },
} });
mount(ResultsPage, { target: document.querySelector("main")!, anchor: document.querySelector("#editor")!, props: screen });
/* the alert area, between the masthead and the entry (pin: alertArea.test › the alert area is stuck at the masthead's foot) */
mount(Alerts, { target: document.body, anchor: document.querySelector("main")!, props: { alerts, onResume: () => acts.resume() } });
placeArea(document.documentElement, document.querySelector(".site-head")!, document.querySelector(".alerts")!);
/* the panels are not modal: a click outside any panel or opener closes
   the slot, and so does Escape. Read from the target, not from
   propagation — the components' handlers are delegated, and a
   stopPropagation there would not reach a document listener anyway. */
document.addEventListener("click", (e) => {
  const t = e.target as Element | null;
  if (!t?.closest(".menu, .opener, .helppanel")) closeOpened(document.activeElement === document.body ? "lost" : "outside");
  /* the results are an opaque overlay over the entry: a click into the
     writing lands on them, so a click outside the row closes it */
  if (!t?.closest(".page-search")) acts.search.toggle(false);
  if (!t?.closest(".page-goto")) acts.goto.title.drop();
});
listenHeldKeys(document, window);
const roundTo = (to: ReturnType<typeof jRound>): void => {
  if (to === "goto" || to === "none") acts.goto.toggle(to === "goto");
  else acts.opener(to, true);
};
const CHORD_ACTS: Record<ChordAct, () => void> = {
  previous: () => session.step("prev"), next: () => session.step("next"),
  round: () => roundTo(jRound(screen.opened, screen.goto.open)),
  title: () => acts.goto.enter(),
  search: () => acts.search.press(),
  lines: () => acts.lines(!screen.linesOpen),
  gotoToolbar: () => acts.gotoToolbar.toggle(),
  today: () => session.today(),
  create: () => acts.create(),
  bookmarks: () => acts.opener("bookmarks", true),
  wordCount: () => session.showWordCount(),
  shortcuts: () => acts.opener("shortcuts", true),
  reference: () => session.copyReference(),
  entryLink: () => session.copyEntryLink(),
  view: () => session.switchView(),
  replace: () => acts.replace.open(),
  help: () => acts.opener("help", true),
  resultsPage: () => acts.search.openPage(true),
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") overlay.open("escape");
  const act = plainChord(e) ? chordAct(e.key, READER, session.here.kind) : null;
  if (!act) return;
  e.preventDefault();
  if (act !== "editor") CHORD_ACTS[act]();
});

const tabs = !READER && typeof BroadcastChannel === "function" ? new BroadcastChannel(NS + "entries") : null;
/* every landed write or delete arms the folder backup, not typing alone:
   an import, a rename or a delete waited for the next launch
   (pin: entries.test › a landed write and a landed delete are told to onLanded) */
let armBackup = (): void => {};
const readerStore = READER ? memEntryStore() : null;
const layer = entryLayer(readerStore ?? idbEntryStore(), { owner: () => alerts.owner(), raise }, { announce: (ekey) => tabs?.postMessage(ekey), onLanded: () => armBackup() });
let bundlePictures: ImageStore | null = null;
const images: ImageStore = READER ? {
  get: (id) => bundlePictures ? bundlePictures.get(id) : Promise.resolve(null),
  set: () => Promise.reject(new Error("nothing is written here")),
  del: () => Promise.reject(new Error("nothing is written here")),
  keys: () => bundlePictures ? bundlePictures.keys() : Promise.resolve([]),
  clear: () => Promise.resolve(),
} : idbImageStore();
const count = (): void => { publish("store", String(Object.keys(layer.cache).length)); };

const win = window as unknown as { showDirectoryPicker?: (opts?: { mode?: "read" | "readwrite" }) => Promise<Dir> };
/* the backup's status line is an info, each step restarting the clock,
   and an error outranks it */
const bkPanel = backupsPanel({
  bk: screen.backups, canPick: () => !!win.showDirectoryPicker, reader: READER,
  layer, images, raise, confirm: (text) => confirm(text), flushSave: () => session.save.flush(),
  showPicture: (key) => images.get(key).then((row) => (row ? URL.createObjectURL(pictureBlob(key, row.bytes)) : null)),
  releasePicture: (url) => URL.revokeObjectURL(url),
});
acts.sweep = bkPanel.sweep;
const backup = backupRunner({
  layer, images, store: idbBackupStore(),
  picker: win.showDirectoryPicker ? () => win.showDirectoryPicker!({ mode: "readwrite" }) : null,
  raise,
  onChange: (state) => { alerts.setTrouble(state.trouble); bkPanel.changed(state); },
});
armBackup = () => backup.scheduleBackup();
acts.backups = () => { void backup.setupBackupFolder(); };
acts.resume = () => { void backup.resumeBackups(); };
/* the masthead reads the open entry: recomputed when the entry or the
   text the store holds changes — an open, a landed save, an import's
   re-render — never per keystroke, since a day's tag list is a walk over
   every key. The heading behind the title row is memoised on the text. */
const journal = journalOf(layer.cache);
let shown = { ekey: "", stored: "" };
let dropStaleCopy = (): void => {};
const refreshMasthead = (): void => {
  const h = session.here;
  screen.masthead = h.kind === "results" ? searchPageMasthead() : mastheadModel(h.date, h.tag, { keys: Object.keys(layer.cache), journal, today: todayKey() });
};
/* the search's query belongs to the entry left */
const leftEntry = (): void => {
  acts.search.left();
  overlay.open("navigated");
};
const entryShown = (stored: string, ekey: string): void => {
  screen.here = session.here;
  dropStaleCopy();
  const view = htmlView(session.shown);
  screen.gutter = !!view && offersInterval(view.dom);
  /* a warning belongs to the entry it was met on (pin: alerts and places
     › another entry clears the warning); one met before any entry was
     shown, an address refused at launch, stays (pin: bridge › an unknown
     book is refused) */
  if (ekey !== shown.ekey) { leftEntry(); if (shown.ekey) alerts.clearWarning(); }
  else acts.replace.check();
  if (screen.gotoToolbar.open) acts.gotoToolbar.reask();
  if (ekey === shown.ekey && stored === shown.stored) return;
  shown = { ekey, stored };
  refreshMasthead();
  life.shown(ekey, stored);
};
/* the cap on the root before anything is drawn */
writeCap(document.documentElement);
const session = startSession({
  mount: mountEl, layer, images, interval: screen.interval, raise,
  owner: () => alerts.owner(),
  onShow: (stored, ekey) => entryShown(stored, ekey),
  onView: (md) => { dropStaleCopy(); screen.markdownMode = md; if (md) overlay.open("markdownMode"); else acts.replace.dismiss(); },
  onSwitch: () => overlay.open("view"),
  onAlreadyHere: () => overlay.open("here"),
  onSelect: () => requestAnimationFrame(() => fmt.place()),
  onHighlight: () => { fmt.suppress(); landing.centreSoon(); },
  onLine: (line) => landing.followSoon(line),
  /* drawn at once: a passage is selected in the entry only once the page
     no longer hides it */
  onHere: (here) => { screen.here = here; acts.search.arrived(); refreshMasthead(); flushSync(); },
  readOnly: READER,
});
/* the one menu area, given before any entry is drawn */
const area = menuArea(browserLayout(document.documentElement), { hold: () => session.holdTop() });
provideMenuArea(area);
/* gathered for a beat and the masthead redrawn once: an import in
   another tab announces every entry it writes */
const heard = new Set<string>();
let hearing: ReturnType<typeof setTimeout> | null = null;
if (tabs) tabs.onmessage = (e: MessageEvent) => {
  if (typeof e.data !== "string") return;
  heard.add(e.data);
  hearing ??= setTimeout(() => {
    hearing = null;
    const keys = [...heard];
    heard.clear();
    Promise.all(keys.map((k) => session.takeTabWrite(k))).then(() => { refreshMasthead(); count(); });
  }, 50);
};
/* leaving the tab with a backup still pending writes it at once, after the
   entry's own flush, registered first so it runs first */
if (!READER) document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") backup.firePendingBackup(); });
acts.interval = (n) => session.setInterval(n);
acts.today = () => session.today();
acts.walk = (dir) => session.step(dir);
acts.lines = (open) => {
  if (open && !screen.gutter) { raise("noLineNumbers"); return; }
  screen.linesOpen = open;
  if (open) { overlay.open("lines"); setTimeout(() => masthead.focusLines(), 0); }
  else session.focusText();
};
const index = indexBuild({
  index: searchIndex(layer.cache, (md) => flattenDocText(parseMarkdown(md)), undefined, __PARSER__),
  keeper: dexieIndexKeeper(READER ? READER_DB + ".index" : NS + "index"),
  schedule: pageSchedule,
  onHidden: (cb) => document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") cb(); }),
});
const answers = new BroadcastChannel(NS + "answers");
const handoff = answerHandoff({ post: (m) => answers.postMessage(m), listen: (f) => answers.addEventListener("message", (e) => f(e.data)) }, (q, scope) => acts.search.handOver(q, scope));
const search = searchActs({
  sr: screen.search, session, layer, journal, alerts, index, near: nearBuild(() => index.rows(), pageSchedule),
  opened: () => overlay.open("search"),
  focusRow: () => masthead.focusSearch(),
  openTab: (href) => { window.open(href, "_blank", "noopener"); },
  handoff,
});
acts.search = search;
const goRow = gotoRowActs({
  gt: screen.goto, session, layer, journal,
  opened: () => overlay.open("goto"),
  focusRow: () => masthead.focusGoto(),
  held: () => !!document.activeElement?.closest(".page-goto"),
});
acts.goto = goRow;
/* CUSTOM SHORTCUTS (⌃⌘S): a code → text table in ONE localStorage key,
   raw text verbatim, device-local. The panel filters by prefix as you
   type and Enter or a row inserts the highlighted expansion at the
   caret, in either view. The editor's text is loaded ONLY on its
   hidden→shown transition and never while dirty, so a reopen after a
   close cannot wipe lines typed but not yet saved; only a landed Save
   makes it read as storage again. */
const SHORTCUTS_KEY = NS + "shortcuts";
const sc = screen.shortcuts;
let shortcuts: Shortcut[] = [];
let shortcutsUnread = false;
/* a table that cannot be read is not an empty one: what was listed stays
   (pin: shortcuts › ⌃⌘S with localStorage refused since) */
const readShortcuts = (): void => {
  const kept = readRaw(SHORTCUTS_KEY);
  shortcutsUnread = kept === undefined;
  if (kept !== undefined) shortcuts = parseShortcuts(kept ?? "");
};
const noShortcuts = (): void => {
  sc.rows = [];
  sc.active = 0;
  sc.empty = shortcutsUnread ? "Shortcuts could not be read — reload." : "No shortcuts yet — add some below.";
  if (!shortcutsUnread && !sc.editing) showEditor(true);
};
const shortcutsError = alerts.owner();
const renderShortcuts = (): void => {
  if (!shortcuts.length) { noShortcuts(); return; }
  sc.rows = filterShortcuts(shortcuts, sc.query);
  sc.empty = sc.rows.length ? "" : "No matches.";
  sc.active = 0;
};
const editorIdle = (): boolean => !sc.editing && !sc.dirty;
const showEditor = (on: boolean): void => {
  if (on && editorIdle()) {
    const kept = readRaw(SHORTCUTS_KEY);
    /* an empty box here, saved, would replace the table that could not be
       read (pin: shortcuts › Edit with localStorage refused) */
    if (kept === undefined) { raise("shortcutsUnread"); return; }
    sc.draft = kept ?? "";
  }
  sc.editing = on;
};
/* WHERE THE KEYS WERE when a card opened or an act began: the window's
   selection, which a button's press leaves where it was. A card that
   inserts reads it at its opening, so a card opened from outside the
   entry inserts nothing (pin: alerts and surfaces › a shortcut chosen with
   no cursor in the entry) */
const caretInEntry = (): boolean => { const a = document.getSelection()?.anchorNode; return !!a && mountEl.contains(a); };
let cardCaret = false;
const openShortcuts = (): void => {
  cardCaret = caretInEntry();
  overlay.open("shortcuts");
  /* read at each opening: another tab may have saved since (pin: shortcuts ›
     ⌃⌘S after another tab's save) */
  readShortcuts();
  sc.query = "";
  sc.editing = false;
  renderShortcuts();
  screen.opened = "shortcuts";
  setTimeout(() => masthead.focusShortcuts(), 0);
};
const insertShortcut = (expansion: string): void => {
  closeOpened();
  if (!cardCaret || !session.insertText(expansion)) { raise("placeCursor"); session.focusText(); }
};
acts.shortcuts.query = (q) => { sc.query = q; renderShortcuts(); };
acts.shortcuts.walk = (dir) => { sc.active = stepped(sc.active, dir, sc.rows.length); };
acts.shortcuts.enter = () => { const row = sc.rows[sc.active]; if (row) insertShortcut(row.expansion); else raise("noShortcut"); };
acts.shortcuts.pick = (i) => { const row = sc.rows[i]; if (row) insertShortcut(row.expansion); };
acts.shortcuts.edit = () => showEditor(!sc.editing);
acts.shortcuts.draft = (v) => { sc.draft = v; sc.dirty = true; };
acts.shortcuts.save = () => {
  try { localStorage.setItem(SHORTCUTS_KEY, sc.draft); }
  catch (e) { shortcutsError.raise("shortcutsNotSaved", { caught: e }); return; }
  shortcutsError.resolve();
  shortcuts = parseShortcuts(sc.draft);
  shortcutsUnread = false;
  sc.dirty = false;
  renderShortcuts();
  raise("shortcutsSaved");
};
acts.shortcuts.escape = () => { closeOpened(); session.focusText(); };
const bm = screen.bookmarks;
const marks = bookmarkStore({
  seed: [{ key: "commonplace/Making Verity Cards", alias: "" }, { key: "commonplace/Verdour", alias: "" }],
  error: alerts.owner(),
  storedKeys: () => layer.storedKeys(),
});
const card = bookmarkActs({
  bm, marks, session, journal, raise, overlay, closeOpened, caretInEntry,
  panel: { isOpen: () => screen.opened === "bookmarks", show: () => { screen.opened = "bookmarks"; } },
  focusPanel: () => masthead.focusBookmarks(),
  keysNow: () => Object.keys(layer.cache),
  warmBlock: () => refuseCold(layer, raise),
  warmed: () => layer.warmed,
});
acts.bookmarks = card;
const openBookmarks = card.open;
const landing = landingActs({
  session, raise,
  conventions: () => conventionsOf(session.current.date, session.current.tag, journal),
  warmed: () => layer.warmed,
  page: windowPage, hand: windowHand,
});
const gotoToolbar = gotoToolbarActs({
  lb: screen.gotoToolbar, session, journal, raise, landing,
  opened: () => overlay.open("gotoToolbar"),
  focusBar: () => masthead.focusGotoToolbar(),
  listen: (type, f) => document.addEventListener(type, f, true),
});
acts.gotoToolbar = gotoToolbar;
acts.replace = replaceActs({
  rb: screen.replace, session, raise,
  opened: () => overlay.open("replace"),
  focusBar: () => masthead.focusReplace(),
});
/* the layout viewport's width on the root, as --client-w: 100vw
   counts a classic scrollbar's width and overflowed by it; observed on the
   root element, not the window's resize, because a scrollbar's arrival
   changes the width and fires no resize */
const clientW = (): void => { document.documentElement.style.setProperty("--client-w", document.documentElement.clientWidth + "px"); };
clientW();
new ResizeObserver(clientW).observe(document.documentElement);
const copy = copyButton({ cp: screen.copy, session, raise });
acts.copyBlock = copy.copyBlock;
dropStaleCopy = copy.dropStale;
const fmt = formatToolbar({
  toolbar: screen.formatToolbar, buttons: () => screen.masthead.buttons, session, raise, mountEl,
  extract: () => life.extract(), head: document.querySelector(".site-head")!,
});
acts.formatToolbar = fmt.act;
const kept = keptState({
  places: { move: session.movePlace, moveAll: session.movePlaces },
  folds: { move: session.moveFolds, drop: session.dropFolds },
  bookmarks: { move: (moves) => marks.move(moves) },
});
const life = lifecycle({
  layer, journal, session,
  shown: () => session.shown,
  caretInEntry,
  dialogs: { prompt: (text, value) => prompt(text, value), confirm: (text) => confirm(text), alert: (text) => alert(text) },
  kept,
  ...pictureMoves(images),
  ui: { raise, redraw: refreshMasthead, replaceHash: (hash) => history.replaceState(null, "", hash), hideBar: () => { screen.formatToolbar.show = false; }, focus: () => session.focusText() },
});
acts.create = () => { life.create(); };
acts.rename = () => { life.rename(); };
acts.delete = () => { life.remove(); };
const openers = openerActs({
  screen, layer, journal, session, closeOpened, openBookmarks, openShortcuts, rereadBackups: bkPanel.reread,
  menus: { open: (name) => acts.menus.open(name), close: (reason) => acts.menus.close(reason), answer: () => acts.menus.answer() },
  open: (opening) => overlay.open(opening),
});
acts.opener = openers.opener;
acts.menus = menuActs({
  ...openers.ports(), area, screen, readOnly: READER, flush: () => session.save.flush(), overlay: () => overlay.open("menu"),
  go: (href) => { location.hash = href; }, openAddress: () => location.hash, act: (name, act) => (act === "shelves" ? acts.shelves() : acts.newRoot(name)),
});
/* A SURFACE OPENED BEFORE THE JOURNAL WAS READ is answered again when the
   read ends, well or badly: the search; the Go to row while nothing has
   been picked in it, its focus put back on its first select; an open
   panel once the pointer has left it, so no row is rebuilt under a
   click, its rows keyed so the keys stay where they were; and the
   backups status (pin: alerts and surfaces ›
   Search opened before the warm) (pin: alerts and surfaces › Go to opened
   before the warm) (pin: alerts and
   surfaces › the bookshelf opened before the warm, the keys on its button) */
const reanswerOpen = (): void => {
  search.reanswer();
  goRow.reanswer();
  openers.reanswer();
};
acts.newRoot = (ns) => {
  closeOpened();
  life.newRoot(ns);
};
acts.shelves = () => {
  closeOpened();
  life.shelves();
};
stage("start");
/* the kept bundle read into the memory store before the open entry is
   primed from it; none kept, the page says where one is found */
const openBundle = (): Promise<void> => keptBundle!.get().then((row) => {
  if (!row) { screen.held = "no backup opened"; raise("noBackupKept"); return; }
  screen.held = heldLabel(row.modified);
  const p = alerts.progress("openingBackup");
  return readBundle(row.file, p.step).then((b) => {
    if (b.written !== null) screen.held = heldLabel(b.written);
    bundlePictures = bundleImages(row.file, b.pictures);
    const keys = Object.keys(b.entries);
    return Promise.all(keys.map((k) => readerStore!.foreignSet(k, b.entries[k]))).then(() => { p.ok(said("bundleOpened", { n: keys.length })); stage("bundle"); });
  }).catch((err: unknown) => { console.error("the backup could not be read", err); p.fail(said("couldntReadBackup", { why: failWhy(err) }), errText(err)); });
});
const wrote = READER ? openBundle() : q.get("store") === "write" ? layer.setEntry("probe/" + Date.now(), "probe").then(() => stage("set"))
  : Promise.resolve();
/* THE OPEN ENTRY FIRST, from ONE store row, before the warm reads the
   whole journal: without it the entry took two seconds to appear after a
   refresh, the time a full read takes over 13,565 rows (pin: places ›
   before the warm). A day opens whether or not its row exists; a keyed
   entry opens once its row is in the cache, and an absent one waits for
   the warm to answer whether it is refused. The masthead lists read the
   whole cache, so they are redrawn when the warm lands. */
let opened = false;
/* a bare launch names the day it opens in the address (pin: alerts and
   surfaces › a bare launch) */
if (!location.hash) history.replaceState(null, "", entryHash(todayKey()));
const h0 = hashParts(asAddress(location.hash));
const opensNow = (found: boolean): boolean => found || entryKey(h0.date, h0.tag) in layer.cache || !nsOf(h0.date);
const primed = wrote.then(() => layer.primeEntry(entryKey(h0.date, h0.tag))).then((found) => {
  if (opensNow(found)) { session.openHash(); opened = true; stage("primed"); }
}, () => {});
/* the one way a step opens a page before the warm lands (pin: places › before the warm),
   and one where it never does (pin: losing nothing › a store that never answers) */
const held = q.get("warm") === "slow" ? () => new Promise<void>((r) => setTimeout(r, 2000))
  : q.get("warm") === "hang" ? () => new Promise<void>(() => {}) : () => undefined;
/* asked once: an unpersisted store may be evicted under storage pressure
   (pin: losing nothing › a store that never answers) */
navigator.storage?.persist?.().catch(() => {});
const loadWatch = loadErrors(LOAD_PATIENCE_MS, alerts.owner());
/* the bundle's own progress line speaks while it is read, however long a
   slow device takes */
if (READER) wrote.then(loadWatch.start); else loadWatch.start();
/* the pages became commonplaces before anything reads the keys: the
   lists, the search index, the backup's folders */
primed.then(held).then(() => layer.warm()).then(() => loadWatch.landed(layer)).then(afterLoad({ layer, pictures: pictureMoves(images), kept: [(moved) => kept.relocate({ moved })], readOnly: READER })).then((migrated) => {
  if (layer.storeReadFailed) { stage("fail"); publish("store", "failed: " + layer.storeReadError); reanswerOpen(); return; }
  stage("all"); count();
  raise("entriesStored", { n: Object.keys(layer.cache).length });
  /* an entry opened from its primed row is redrawn only where the warm
     changes it: the masthead lists, and whether a contents page folds (pin:
     places › the warm landed) */
  if (!opened || session.hashDeferred) session.openHash(); else { refreshMasthead(); session.refreshFolds(); }
  /* an entry opened before the migration shows the links it rewrote */
  if (migrated) session.refresh();
  reanswerOpen();
  landing.replayOwed();
  index.build();
  /* `?corner=pill` draws the paused pill on a profile with no backup
     folder, AFTER the launch run, which clears the trouble of an
     unconfigured backup: the one state no headless run reaches */
  if (!READER) backup.runBackup().then(() => { if (q.get("corner") === "pill") alerts.setTrouble("paused"); });
});
const folders = folderActs({
  session, layer, images, alerts, picker: () => win.showDirectoryPicker?.bind(window), count, refreshMasthead,
  warmBlock: () => refuseCold(layer, raise),
});
acts.export = folders.exportAll;
acts.import = folders.importFolder;

