import { section, laid, view, write, page, ctx, A, R, S, shot, log, go, seededIn, setAnswer, rest, openGotoRow, settled, jump, keep, STANZA_SEEDS, type Tree, closeCorner, saidText, waitForSaid } from "./kit.ts";
import { waitShown, waitState } from "../adapters/waits.ts";

section("alerts and surfaces", async () => {
  await alertsOpening();
  await importRefusedFilesOnly();
  await blockPictureHoverCopied();
});
async function alertsOpening(): Promise<void> {
  await chordWithCapsLock();
  await lineNumberingKeptAcross();
}
async function chordWithCapsLock(): Promise<void> {
  await go("commonplace/Horace");
  await view(false);
  await dismiss();
  await page.click(S.editor);
  /* the key as Caps Lock spells it: a press with ⌘ held reaches the page lower-cased */
  await page.evaluate(() => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "K", code: "KeyK", ctrlKey: true, metaKey: true, bubbles: true, cancelable: true })));
  await rest(page);
  await log("⌃⌘K with Caps Lock", { searchOpen: await page.evaluate(() => { const d = document.querySelector(".page-search"); return !!d && (d.tagName === "DETAILS" ? d.open : !d.hidden); }) });
  await page.keyboard.press("Escape");
  await page.goto(A.url("").replace(/#$/, ""));
  await waitState(page, { name: "entry", ms: 2000 }, () => location.hash.length > 1);
  await log("a bare launch", { hash: await page.evaluate(() => location.hash) });
  await go("commonplace/Horace");
  await view(false);
  /* picked with the row open, as a hand picks it */
  await page.keyboard.press("Control+Meta+l");
  await rest(page);
  await setLines("1");
  await rest(page);
  await page.reload();
}
async function lineNumberingKeptAcross(): Promise<void> {
  await A.waitEntry(page, "commonplace/Horace");
  await page.waitForTimeout(500);
  await log("Line numbering kept across a reload", { interval: await page.evaluate((s) => document.querySelector(s)?.value ?? null, LINES) });
  await page.keyboard.press("Control+Meta+l");
  await rest(page);
  await setLines("5");
}
const LINES = ".page-lines select";
const setLines = (v: string) => page.evaluate(([s, v]) => { const e = document.querySelector(s); if (!e) return; e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }, [LINES, v]);
async function importRefusedFilesOnly(): Promise<void> {
  await rest(page);
  await page.keyboard.press("Control+Meta+l");
  await rest(page);
  /* a folder picker answering with what each import reads */
  await picked({ name: "export", kids: [{ name: "stray.md", text: "x\n" }] });
  await page.click(importButton);
  await page.waitForTimeout(500);
  const first = await corner();
  await jump(page, 4000);
  await log("an import of refused files only", { corner: first, fourSecondsOn: await corner() });
  await dismiss();
  await picked({ name: "export", kids: [{ name: "commonplace", kids: [{ name: "Trip--Log.md", text: "a\n" }, { name: "Trip-Log.md", text: "b\n" }] }] });
  await page.click(importButton);
  await page.waitForTimeout(500);
  await log("an import of two files for one entry", { corner: await corner() });
  await dismiss();
  await write("commonplace/Pic Fail", "x\n");
  await R.caretAfter(page, "x", 1);
  await rest(page);
  await page.evaluate(() => { const P = IDBObjectStore.prototype; window.__idb = [P.put, P.add]; const full = () => { throw new DOMException("full", "QuotaExceededError"); }; P.put = full; P.add = full; });
  await R.pastePng(page);
  await waitForSaid(/storage full/, 1500);
  await page.evaluate(() => { const P = IDBObjectStore.prototype; [P.put, P.add] = window.__idb; });
  await log("a picture whose write fails", { corner: await corner() });
  await dismiss();
  await write("commonplace/Pic Copy", "::: note\nx\n:::\n");
  await R.caretAfter(page, "x", 1);
  await rest(page);
  await R.pastePng(page);
  await waitShown(page, { name: "picture", ms: 1500 }, S.editor + " div.note img");
  await page.hover(S.editor + " div.note");
  await rest(page);
  await page.click(S.copybtn, { timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(500);
}
const importButton = ".toolbtn[title^='Import'], #importbtn";
async function blockPictureHoverCopied(): Promise<void> {
  await pictureBlockHoverCopied();
  await bookmarkLinkInMarkdownMode();
}
async function pictureBlockHoverCopied(): Promise<void> {
  await log("a block with a picture hover-copied", { pictureCarried: await page.evaluate(async () => { try { const items = await navigator.clipboard.read(); const html = items[0].types.includes("text/html") ? await (await items[0].getType("text/html")).text() : ""; return /<img[^>]+src="data:image\//.test(html); } catch (e) { return String(e); } }) });
  await go("commonplace/Horace");
  await view(false);
  const before = await A.stored(page, "commonplace/Horace");
  await gotoToolbarReasked(before);
  await resultAfterMoreTyping();
  await formatToolbarUnderMasthead();
  await copyButtonAfterNavigation();
  await failedCopyPinClicked();
  await shortcutWithNoCursor(before);
}
async function gotoToolbarReasked(before: string): Promise<void> {
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  const asked = await boxes();
  await A.foreignWrite(page, "commonplace/Horace", before.replace(/\n*$/, "") + "\n\nand on ⟨5⟩ here\n");
  await page.waitForTimeout(1200);
  await log("the Go to toolbar re-asked when the entry gains a page marker", { before: asked, after: await boxes() });
  const lineBox = await page.evaluate(() => { const r = document.querySelector("#lineinput")?.getBoundingClientRect(); return r ? { x: r.left + 5, y: r.top + r.height / 2 } : null; });
  const into = await page.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? { x: r.left + 60, y: r.top + 120 } : null; }, S.editor);
  if (lineBox && into) { await page.mouse.move(lineBox.x, lineBox.y); await page.mouse.down(); await page.mouse.move(into.x, into.y, { steps: 6 }); await page.mouse.up(); }
  await rest(page);
  await log("a drag from the Line box out over the entry", { barOpen: (await boxes()).line });
  await page.keyboard.press("Escape");
  await A.foreignWrite(page, "commonplace/Horace", before);
  await page.waitForTimeout(1200);
}
async function resultAfterMoreTyping(): Promise<void> {
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+k");
  await rest(page);
  await page.keyboard.type("atavis");
  await jump(page, 800);
  await page.keyboard.type(" zzz", { delay: 10 });
  await page.click(S.searchRows + ".hit", { timeout: 1000 }).catch(() => {});
  await page.waitForTimeout(600);
  await log("a result clicked after more typing", { selected: await page.evaluate(() => document.getSelection()?.toString() || "") });
}
async function formatToolbarUnderMasthead(): Promise<void> {
  await go("commonplace/Horace");
  await view(false);
  await page.keyboard.press("Escape");
  await R.selectBetween(page, "Maecenas", "Maecenas");
  await rest(page);
  /* the toolbar over the first line, under the masthead: a row opening grows the masthead down over it */
  const was = await underMasthead();
  await page.keyboard.press("Control+Meta+l");
  await page.waitForTimeout(400);
  await log("the format toolbar after Line numbering opens", { clearBefore: was, clearAfter: await underMasthead() });
}
async function copyButtonAfterNavigation(): Promise<void> {
  await page.keyboard.press("Control+Meta+l");
  await rest(page);
  await go("commonplace/Pic Copy");
  await view(false);
  await page.hover(S.editor + " div.note");
  await rest(page);
  const over = await page.evaluate((s) => document.querySelector(s)?.classList.contains("show") ?? null, S.copybtn);
  await page.evaluate(() => { location.hash = "#commonplace/Links"; });
  await A.waitEntry(page, "commonplace/Links", 800);
  await rest(page);
  await log("the copy button after a navigation", { over, after: await page.evaluate((s) => document.querySelector(s)?.classList.contains("show") ?? null, S.copybtn) });
  await log("a link's tooltip", { title: await page.evaluate((s) => document.querySelector(s + " a")?.title ?? null, S.editor), outside: await page.evaluate((s) => document.querySelector(s + " a[href^='https:']")?.title ?? null, S.editor) });
  await R.selectBetween(page, "link", "link");
  await rest(page);
  await log("the Tag button's tooltip", { title: await page.evaluate((s) => document.querySelector(s)?.title ?? null, S.fmtTag) });
}
async function failedCopyPinClicked(): Promise<void> {
  await page.click(S.editor);
  await refuse();
  await page.keyboard.press("Control+Meta+c");
  await rest(page);
  await restore();
  await closeCorner();
  await rest(page);
  await log("a failed copy's error clicked", { clipboard: (await R.clipboardText(page)).replace(/\(#[^)]*\)/, "(…)") });
  await log("the tab's icon", { icon: await page.evaluate(() => !!document.querySelector("link[rel~='icon']")?.getAttribute("href")) });
}
async function shortcutWithNoCursor(before: string): Promise<void> {
  await keep("shortcuts", "sig: Sean Miller\nmd: markdown");
  await page.reload();
  await A.waitWarm(page);
  await go("commonplace/Horace");
  await view(false);
  await page.click(".site-head", { timeout: 1000 }).catch(() => {});
  await page.evaluate(() => { const h = document.querySelector(".site-head, header"); if (h) { const r = document.createRange(); r.selectNodeContents(h); r.collapse(true); const s = document.getSelection(); s.removeAllRanges(); s.addRange(r); } });
  await page.keyboard.press("Control+Meta+s");
  await rest(page);
  await page.click(S.shortcutsInput, { timeout: 1000 }).catch(() => {});
  await page.keyboard.type("md");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("a shortcut chosen with no cursor in the entry", { corner: await corner(), unchanged: (await A.stored(page, "commonplace/Horace")) === before });
}
const pressBookmarkLink = async (): Promise<void> => {
  await page.keyboard.press("Control+Meta+b");
  await rest(page);
  await page.click(".bookmark-link[aria-label='Link to Links']", { timeout: 2000 }).catch(() => {});
  await rest(page);
};
/* a heading's line, a code fence and a link refuse it in markdown mode, as they do a new entry's */
async function refusedInMarkdownMode(): Promise<void> {
  for (const [label, name, md, needle] of [
    ["a bookmark's link on a heading's line in markdown mode", "commonplace/Heading Line", "# Heading Line\n\nx\n", "Line"],
    ["a bookmark's link in a code fence in markdown mode", "commonplace/Fence Line", "```\nsome code\n```\n", "code"],
    ["a bookmark's link inside a link in markdown mode", "commonplace/Link Line", "see [the link](#commonplace/Horace) now\n", "e li"],
    ["a bookmark's link inside a bare address in markdown mode", "commonplace/Address Line", "see https://example.org/page now\n", "example"],
    ["a bookmark's link right after an exclamation mark in markdown mode", "commonplace/Bang Line", "Wow! next\n", " next"],
    ["a bookmark's link before a list's marker in markdown mode", "commonplace/List Line", "- item\n- two\n", "- item"],
    ["a bookmark's link in an entry that cannot be drawn", "commonplace/Undrawn", "```\ncode\n```\n\n::: grid\nloose\n:::\n", "code"],
  ]) {
    await write(name, md);
    await view(true);
    await R.markdownCaretTo(page, needle);
    await keep("bookmarks", '["2026-09-06","commonplace/Horace","commonplace/Links"]');
    await pressBookmarkLink();
    await log(label, { md: await stored(), corner: await corner() });
  }
}
async function bookmarkLinkInMarkdownMode(): Promise<void> {
  await page.keyboard.press("Escape");
  await refusedInMarkdownMode();
  await write("commonplace/Source Link", "x\n");
  await view(true);
  await R.markdownCaretTo(page, "x");
  await page.keyboard.press("End");
  await keep("bookmarks", '["2026-09-06","commonplace/Horace","commonplace/Links"]');
  await page.keyboard.press("Control+Meta+b");
  await rest(page);
  await page.click(".bookmark-link[aria-label='Link to Links']", { timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(400);
  await log("a bookmark's link in markdown mode", { md: (await stored()).replace(/\(#[^)]*\)/, "(…)") });
  await view(false);
  const slow = await ctx.newPage();
  await slow.goto(A.url("commonplace/Horace", "warm=slow"));
  await rest(slow);
  await slow.keyboard.press("Control+Meta+k");
  await rest(slow);
  await slow.keyboard.type("atavis");
  await slow.waitForTimeout(400);
  const loading = await slow.evaluate((s) => [...document.querySelectorAll(s)].map((l) => l.textContent.trim()).join(" | ").slice(0, 40), S.searchRows);
  await warmed(slow);
  await log("Search opened before the warm", { loading, rows: await slow.evaluate((s) => document.querySelectorAll(s + ".hit, " + s + ":not(.empty)").length > 0, S.searchRows) });
  /* the Go to row and the bookshelf, each opened on a fresh slow launch with the keys left in it */
  const options = () => slow.evaluate(() => [...document.querySelectorAll(".page-goto select")].reduce((n, s) => n + s.options.length, 0));
  await slow.goto(A.url("commonplace/Horace", "warm=slow&again=1"));
  await rest(slow);
  await openGotoRow(slow);
  await rest(slow);
  const gotoBefore = await options();
  await warmed(slow);
  await log("Go to opened before the warm", { more: (await options()) > gotoBefore, focusInRow: await slow.evaluate(() => !!document.activeElement?.closest(".page-goto")) });
  const shelf = () => slow.evaluate(() => { const p = document.querySelector(".menu"); return p ? p.querySelectorAll("a").length : -1; });
  await slow.goto(A.url("commonplace/Horace", "warm=slow&again=2"));
  await rest(slow);
  await slow.click(S.bookshelfOpener, { timeout: 2000 }).catch(() => {});
  await rest(slow);
  await slow.evaluate(() => document.querySelector(".menu .menu-act")?.focus());
  await slow.mouse.move(5, 700);
  const shelfBefore = await shelf();
  await warmed(slow);
  await log("the bookshelf opened before the warm, the keys on its button", { before: shelfBefore, after: await shelf(), keysOnButton: await slow.evaluate(() => !!document.activeElement?.matches(".menu-act")) });
  await slow.close();
}
/* a slowed launch's warm, and the page held still after it */
const warmed = async (p: typeof page): Promise<void> => { await A.waitWarm(p); await settled(p); };
const corner = saidText;
const dismiss = closeCorner;
const stored = async () => ((await A.stored(page)) ?? "").replace(/\n+$/, "");
const picked = (tree: Tree) => page.evaluate((tree) => {
    const file = (name: string, text: string) => ({ kind: "file", name, getFile: () => Promise.resolve(new File([text], name)) });
    const build = (n: Tree): unknown => n.text !== undefined ? file(n.name, n.text) : { kind: "directory", name: n.name, values: async function* () { for (const k of n.kids) yield build(k); } };
    window.showDirectoryPicker = () => Promise.resolve(build(tree));
    window.confirm = () => false;
  }, tree);
const boxes = () => page.evaluate(() => { const v = (s: string) => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }; return { line: v("#lineinput"), page: v("#pageinput") }; });
const underMasthead = () => page.evaluate(() => { const b = document.querySelector(".fmt")?.getBoundingClientRect(), h = document.querySelector(".site-head, header")?.getBoundingClientRect(); return b && h ? b.top >= h.bottom - 1 : null; });
const refuse = () => page.evaluate(() => { const c = navigator.clipboard; window.__clip = [c.write, c.writeText, document.execCommand]; c.write = () => Promise.reject(new Error("refused")); c.writeText = () => Promise.reject(new Error("refused")); document.execCommand = () => false; });
const restore = () => page.evaluate(() => { const c = navigator.clipboard, [a, b, x] = window.__clip; c.write = a; c.writeText = b; document.execCommand = x; });
section("pill", async () => {
  await page.goto(A.url("commonplace/Horace", "corner=pill"));
  await A.waitWarm(page);
  /* the pill is set after the launch's backup run, which ends after the
     warm: read on the warm alone, it was missed 1 run in 10 */
  await waitState(page, { name: "backup", ms: 5000 }, () => document.querySelector(".backup-paused")?.hidden === false);
  await log("with ?corner=pill", await laid(R.pill));
  if (shot) await page.screenshot({ path: shot.replace(/\.png$/, "-pill.png"), clip: { x: 500, y: 500, width: 500, height: 100 } });
});
section("a rename keeps a label's marks", async () => {
  /* last of all: the commonplaces seeded here would show in the lists of any
     section after */
  /* a hand-written label part italic, its entry renamed: the label keeps its marks */
  await A.foreignWrite(page, "commonplace/Rename Host", "See [the *Ideas* page](#commonplace/Rename%20Host/Ideas) here.\n");
  await A.foreignWrite(page, "commonplace/Rename Host/Ideas", "ideas\n");
  await go("commonplace/Rename%20Host");
  await go("commonplace/Rename%20Host/Ideas");
  setAnswer("Plans");
  await page.click(S.renameSubEntry);
  await A.waitEntry(page, "commonplace/Rename Host/Plans", 5000);
  for (let i = 0; i < 30 && !((await A.stored(page, "commonplace/Rename Host")) || "").includes("/Plans"); i++) await rest(page);
  await log("renamed under a label part italic", { entry: await A.entry(page), host: ((await A.stored(page, "commonplace/Rename Host")) || "").split("\n")[0] });
  setAnswer(null);
});
section("shelves", async () => {
  /* the bookshelf's shelves: an entry Shelves names them in order and the authors on each; the list heads each shelf and sets its authors in, the go-to box groups by shelf */
  await bookshelfShelves();
  await goBoxShelves();
  await shelvesSearched();
  await shelvesSearchedFollowing();
});
async function bookshelfShelves(): Promise<void> {
  /* an author the Shelves entry does not list, for the shelf with no list */
  await A.foreignWrite(page, "bookshelf/Spenser, Edmund", STANZA_SEEDS["bookshelf/Spenser, Edmund"]);
  await A.foreignWrite(page, "bookshelf/Shelves", "# Shelves\n\n## Latin\n- [Boethius](#bookshelf/Boethius)\n- [Browning](#bookshelf/Browning%2C%20Robert)\n\n## English\n");
  /* read back before the reload: a reload during the write's commit read the store without it */
  const seeded = await seededIn("bookshelf/Shelves");
  await page.goto(A.url("2026-09-06"));
  await A.waitEntry(page, "2026-09-06", 5000);
  await page.click(S.bookshelfOpener);
  /* the list is answered again when the store's read ends: the shelves come with it */
  const shelvesShown = await waitShown(page, { name: "shelf", ms: 5000 }, ".menu .shelf");
  await log("the bookshelf on its shelves", { seeded, shelvesShown, rows: await list() });
  await page.click(".menu button.menu-act:has-text('Shelves…')");
  await A.waitEntry(page, "bookshelf/Shelves", 5000);
  await log("Shelves… clicked", { entry: await A.entry(page), menu: await R.menu(page) });
  /* a shelf renamed, the list opened at once: the list reads the text as typed */
  await R.selectFrom(page, ["Latin", 0], ["Latin", 5]);
  await rest(page);
  await page.keyboard.type("Classical");
  /* the toolbar the double-click floated hides once the typing has collapsed the selection: read before it went, the screen said so */
  await waitState(page, { name: "toolbar", ms: 2000 }, () => !document.querySelector(".fmt")?.classList.contains("show"));
  await page.click(S.bookshelfOpener);
  await waitShown(page, { name: "shelf", ms: 5000 }, ".menu .shelf");
  await log("a shelf renamed, the list opened at once", { rows: await list() });
}
const list = () => page.evaluate(() => { const p = document.querySelector(".menu"); return p ? [...p.children].map((e) => (e.classList.contains("shelf") ? "## " : e.classList.contains("shelved") ? "  " : "") + e.textContent + (e.classList.contains("shelved") ? " @" + Math.round(parseFloat(getComputedStyle(e).paddingLeft)) : "")) : null; });
async function goBoxShelves(): Promise<void> {
  await page.keyboard.press("Escape");
  await go("2026-09-06");
  await openGotoRow(page);
  await rest(page);
  await log("the go-to box on its shelves", await groups(S.gotoDestination));
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+Meta+k");
  await waitState(page, { name: "search", ms: 5000 }, (s) => document.querySelector(s + " optgroup") && document.activeElement?.classList.contains("search-input"), S.searchScope);
  await log("the search scopes on their shelves", await groups(S.searchScope));
  await page.selectOption(S.searchScope, { label: "All Classical" });
}
const groups = (sel: string) => page.evaluate((sel) => [...document.querySelectorAll(sel + " optgroup")].map((g) => g.label + ": " + (g.label === "Commonplaces" ? g.querySelectorAll("option").length + " commonplaces" : [...g.querySelectorAll("option")].map((o) => o.textContent).join("|"))), sel);
async function shelvesSearched(): Promise<void> {
  /* a word only one author's book holds, then one only the other's: each found under the shelf */
  for (const q of ["uisu", "silk-mills"]) {
    await page.click(".page-search input");
    await page.keyboard.press("Meta+a");
    await page.keyboard.type(q);
    await waitState(page, { name: "search", ms: 5000 }, (q) => document.querySelector(".page-search input")?.value === q, q);
    await waitState(page, { name: "search", ms: 5000 }, (q) => { const li = [...document.querySelectorAll(".search-results li.hit")]; return li.length > 0 && li.every((e) => e.innerText.toLowerCase().includes(q)); }, q);
    await log("searched " + q + " under All Classical", await page.evaluate(() => ({ scope: document.querySelector(".page-search select")?.selectedOptions[0]?.textContent, where: [...document.querySelectorAll(".search-results .where")].map((w) => w.textContent) })));
  }
}
async function shelvesSearchedFollowing(): Promise<void> {
  await page.keyboard.press("Escape");
}
section("alerts and places", async () => {
  /* the error and the warning alone: where they stand under the masthead, the warning faded ten seconds on, the error above it, the warning's click, another entry clearing it, an open toolbar under the alert area. An info or a success beside them is no part of it */
  await write("commonplace/Plain", "# Plain\n\nSome words.");
  await settled(page);
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R with nothing selected", await standing());
  await jump(page, 10000);
  await log("ten seconds on", await standing());
  await write("commonplace/Warned", "# Warned\n\n::: versey\nline\n:::");
  await settled(page);
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R on an entry opened with an error", await standing());
  await page.click(".alert.warning");
  await rest(page);
  await log("the warning clicked", { ...(await standing()), clipboard: await page.evaluate(() => navigator.clipboard.readText()).catch((e) => "clipboard: " + e) });
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await go("commonplace/Plain");
  await settled(page);
  await log("another entry clears the warning", await standing());
  await write("commonplace/Lined", "# Lined\n\n::: verse\nthe first line\nthe second line\n:::");
  await settled(page);
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await page.keyboard.type("9");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G with a line the entry lacks", { ...(await standing()), barUnderTheAlertArea: await page.evaluate(() => Math.round(document.querySelector(".goto-toolbar")!.getBoundingClientRect().top - document.querySelector(".alerts")!.getBoundingClientRect().bottom)) });
  await page.keyboard.press("Escape");
});
/* the error and the warning live, as the page publishes them, and where each is drawn: across the page, how far under the masthead */
const standing = () => page.evaluate(() => {
  const live = window.__published("alerts"), head = document.querySelector("header.site-head")!.getBoundingClientRect().bottom;
  const one = (kind: "error" | "warning") => {
    if (!live[kind]) return null;
    const r = document.querySelector(".alert." + kind)!.getBoundingClientRect();
    return { text: live[kind], across: Math.round(r.width) >= Math.round(innerWidth * 0.9), under: Math.round(r.top - head) };
  };
  return { error: one("error"), warning: one("warning") };
});
section("the entry's top", async () => {
  /* the entry starts at the alert area's foot, whatever its first block or view: the area is its top margin */
  await write("commonplace/Plain", "# Plain\n\nSome words.");
  await log("an entry opening on a heading", await belowAlerts());
  const word = await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector(".page > h1")!.firstChild!); const b = r.getBoundingClientRect(); return { x: b.left + 4, y: b.top + b.height / 2 }; });
  await page.mouse.dblclick(word.x, word.y);
  await rest(page);
  await log("a word on the first line double-clicked", await barAgainstAlerts());
  await page.keyboard.press("ArrowRight");
  await rest(page);
  await log("the selection collapsed", await belowAlerts());
  await write("commonplace/Para", "Some words first.\n\n# Later");
  await log("an entry opening on a paragraph", await belowAlerts());
  await write("commonplace/Verse First", "::: verse\nOne line\nTwo lines\n:::");
  await log("an entry opening on a verse block", await belowAlerts());
  await write("commonplace/Grid First", "::: grid\n::: card-light-green\nA card\n:::\n:::");
  await log("an entry opening on a grid", await belowAlerts());
  await write("commonplace/Para", "Some words first.\n\n# Later");
  await view(true);
  await log("markdown mode", await belowAlerts());
  await view(false);
  await openGotoRow(page);
  await rest(page);
  await log("the Go to row open", await belowAlerts());
  await page.keyboard.press("Escape");
});
const belowAlerts = async () => {
  await settled(page);
  return page.evaluate(([src]) => {
    window.scrollTo(0, 0);
    const foot = document.querySelector(".alerts")!.getBoundingClientRect().bottom;
    const first = document.querySelector(src) ?? document.querySelector(".page > :first-child");
    return { below: first ? Math.round(first.getBoundingClientRect().top - foot) : null };
  }, [S.markdown]);
};
const barAgainstAlerts = async () => { await settled(page); return page.evaluate(() => {
  const toolbar = document.querySelector(".fmt.show")?.getBoundingClientRect(), foot = document.querySelector(".alerts")!.getBoundingClientRect().bottom;
  const sel = getSelection()!.rangeCount ? getSelection()!.getRangeAt(0).getBoundingClientRect() : null;
  const moved = parseFloat((document.querySelector("#editor") as HTMLElement).style.paddingTop) || 0;
  return toolbar && sel ? { selected: getSelection()!.toString(), clearOfAlerts: toolbar.top >= foot, overSelection: toolbar.bottom <= sel.top, textMoved: moved > 0 } : { shown: false };
}); };
section("choices that cannot be kept", async () => {
  /* a Line numbering choice and a shortcuts save, the storage full and then refused: each says which, and the next kept takes its error down */
  const failing = (name: string | null) => page.evaluate((name) => {
    window.__setItem ??= Storage.prototype.setItem;
    Storage.prototype.setItem = name === null ? window.__setItem : () => { throw new DOMException("not kept", name); };
  }, name);
  const standing = async () => (await R.standingText(page)) ?? null;
  const choose = async (v: string) => { await setLines(v); await rest(page); return standing(); };
  const save = async () => { await page.click(S.shortcutsSave); await rest(page); return standing(); };
  await go("commonplace/Horace");
  await page.keyboard.press("Control+Meta+l");
  await rest(page);
  await failing("QuotaExceededError");
  const full = await choose("10");
  await failing("SecurityError");
  const refused = await choose("1");
  await failing(null);
  await log("Line numbering that cannot be kept", { full, refused, kept: await choose("5") });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+Meta+s");
  await rest(page);
  await page.fill(S.shortcutsEditor, "sig: Sean Miller");
  await failing("QuotaExceededError");
  const fullSave = await save();
  await failing("SecurityError");
  const refusedSave = await save();
  await failing(null);
  await log("shortcuts that cannot be saved", { full: fullSave, refused: refusedSave, kept: await save() });
});
