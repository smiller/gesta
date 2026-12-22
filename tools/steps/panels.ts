import { section, page, ctx, A, R, S, log, go, wheelTo, setAnswer, rest, settled, saidText, keep, seed } from "./kit.ts";

section("shortcuts", async () => {
  /* shortcuts: ⌃⌘S with an empty table opens the editor; a table saved; a code typed and Enter inserts at the caret */
  await go("commonplace/Expanded");
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+s");
  await rest(page);
  await log("⌃⌘S, no table yet", await R.shortcuts(page));
  await page.fill(S.shortcutsEditor, "sig: Sean Miller\nmd: markdown");
  await page.click(S.shortcutsSave);
  await rest(page);
  await log("saved", { ...(await R.shortcuts(page)), corner: await saidText() });
  await page.click(S.shortcutsInput);
  await page.keyboard.type("m");
  await rest(page);
  await log("m typed", (await R.shortcuts(page)).rows);
  await page.keyboard.press("Enter");
  await rest(page);
  await log("Enter", { panel: await R.shortcuts(page), text: await R.editorTextHead(page) });
  /* a second tab saves a table: this one, not reloaded, lists it at the next ⌃⌘S and inserts from it */
  const other = await page.context().newPage();
  await other.goto(A.url("commonplace/Expanded"));
  await A.waitEntry(other, "commonplace/Expanded");
  await other.keyboard.press("Control+Meta+s");
  await rest(other);
  await other.click(S.shortcutsEdit);
  await other.fill(S.shortcutsEditor, "sig: Sean Miller\nmd: markdown\nht: hypertext");
  await other.click(S.shortcutsSave);
  await rest(other);
  await other.close();
  await page.bringToFront();
  await page.keyboard.press("Control+Meta+s");
  await rest(page);
  await log("⌃⌘S after another tab's save", await R.shortcuts(page));
  await page.keyboard.type("ht");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("ht typed and Enter", { panel: await R.shortcuts(page), text: await R.editorTextHead(page) });
  await shortcutsUnread();
});
async function shortcutsUnread(): Promise<void> {
  /* localStorage refused in a tab that has listed its shortcuts: they stay, and Edit opens no empty box; a tab that never read them says so, and opens none */
  const refuse = (): void => { Object.defineProperty(window, "localStorage", { configurable: true, get(): never { throw new DOMException("site data blocked", "SecurityError"); } }); };
  await page.evaluate(() => { window.__storage = Object.getOwnPropertyDescriptor(window, "localStorage"); });
  await page.evaluate(refuse);
  await page.keyboard.press("Control+Meta+s");
  await rest(page);
  await log("⌃⌘S with localStorage refused since", await R.shortcuts(page));
  await page.click(S.shortcutsEdit);
  await rest(page);
  await log("Edit with localStorage refused", { ...(await R.shortcuts(page)), corner: await saidText() });
  await page.evaluate(() => { Object.defineProperty(window, "localStorage", window.__storage!); });
  await page.click(S.shortcutsEdit);
  await rest(page);
  await log("Edit, localStorage back", { draft: await page.inputValue(S.shortcutsEditor, { timeout: 1000 }) });
  await page.keyboard.press("Escape");
  const blocked = await ctx.newPage();
  await blocked.addInitScript(refuse);
  await blocked.goto(A.url("commonplace/Expanded"));
  await A.waitEntry(blocked, "commonplace/Expanded", 8000);
  await blocked.keyboard.press("Control+Meta+s");
  await rest(blocked);
  await log("⌃⌘S in a tab localStorage was always refused", { blocked: await R.shortcuts(blocked) });
  await blocked.close();
}
section("bookmarks", async () => {
  /* bookmarks: ⌃⌘B on a day, A adds it, 1 jumps to it from elsewhere, a key given and typed, × deletes */
  await go("2026-09-06");
  await page.keyboard.press("Control+Meta+b");
  await rest(page);
  await log("⌃⌘B on a day", await R.bookmarks(page));
  await page.keyboard.press("a");
  await rest(page);
  await log("A pressed", await R.bookmarks(page));
  await page.keyboard.press("Escape");
  await go("commonplace/Horace", 5000);
  await page.keyboard.press("Control+Meta+b");
  await rest(page);
  await page.keyboard.press("1");
  await A.waitEntry(page, "2026-09-06", 5000);
  await log("1 from Horace", { entry: await A.entry(page), panel: await R.bookmarks(page) });
  await page.keyboard.press("Control+Meta+b");
  await rest(page);
  await page.click(S.bookmarkKey);
  await rest(page);
  await page.keyboard.type("fb");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("keyed fb", await R.bookmarks(page));
  await page.keyboard.press("f");
  await rest(page);
  await log("f typed", { lit: await R.bookmarksLit(page) });
  await page.keyboard.press("b");
  await rest(page);
  await log("b typed, already here", { panel: await R.bookmarks(page), corner: await saidText() });
  /* the same press over a selection: the focus back, the selection as it stood */
  await R.selectBetween(page, "food", "love");
  /* the format toolbar shown before the chord: two frames after the selection, under
     load, the chord came first and the reading lost the selection */
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+b");
  await rest(page);
  await page.keyboard.type("fb");
  await rest(page);
  await log("fb over a selection, already here", { corner: await saidText() });
  await page.keyboard.press("Control+Meta+b");
  await rest(page);
  await page.click(S.bookmarkDel);
  await rest(page);
  await log("× pressed", await R.bookmarks(page));
  await page.keyboard.press("Escape");
});
section("bookmarks damaged", async () => {
  /* a damaged list: ⌃⌘B says so and A is refused with its error; repaired by hand, the next ⌃⌘B shows its rows without a reload, and A lands, resolving the error; a reload ends the step so the error is not carried on, back on the day the next step reads */
  await go("commonplace/Horace", 5000);
  await page.evaluate((k) => localStorage.setItem(k, "not json"), A.bookmarksKey);
  await page.reload();
  await A.waitEntry(page, "commonplace/Horace");
  await A.waitWarm(page);
  await page.keyboard.press("Control+Meta+b");
  await rest(page);
  await log("⌃⌘B over a damaged list", await R.bookmarks(page));
  await page.keyboard.press("a");
  await rest(page);
  await log("A over a damaged list", { panel: await R.bookmarks(page), corner: await saidText(), stored: await page.evaluate((k) => localStorage.getItem(k), A.bookmarksKey) });
  await page.keyboard.press("Escape");
  await page.evaluate((k) => localStorage.setItem(k, '["2026-09-06"]'), A.bookmarksKey);
  await page.keyboard.press("Control+Meta+b");
  await rest(page);
  await log("⌃⌘B over the list repaired", await R.bookmarks(page));
  await page.keyboard.press("a");
  await rest(page);
  await log("A over the list repaired", { panel: await R.bookmarks(page), standing: (await R.standingText(page)) ?? "none" });
  await page.keyboard.press("Escape");
  await page.reload();
  await A.waitEntry(page, "commonplace/Horace");
  await A.waitWarm(page);
  await go("2026-09-06");
});
section("backups", async () => {
  /* the backups panel: the button opens the panel, the keys in it; unconfigured, the setup button alone; Escape closes, the keys back in the entry */
  await page.click(S.backupsButton);
  await rest(page);
  await log("backups", await R.backups(page));
  await page.keyboard.press("Escape");
  await log("Escape", { panel: await R.backupsOpen(page) });
});
section("panels above the window's foot", async () => {
  /* each panel longer than the window, an alert standing: its foot stays on screen */
  await keep("bookmarks", JSON.stringify(Array.from({ length: 20 }, (_, i) => ({ key: "2026-08-" + (i + 1 + "").padStart(2, "0"), alias: "b" + i }))));
  await keep("shortcuts", Array.from({ length: 20 }, (_, i) => "k" + i + ": expansion " + i).join("\n"));
  await seed({});
  await page.setViewportSize({ width: 1000, height: 400 });
  await page.keyboard.press("Control+Meta+c");
  await rest(page);
  const foot = async (label: string, open: () => Promise<void>) => { await open(); await rest(page); await log(label + " longer than the window", await R.panelFoot(page)); await page.keyboard.press("Escape"); await rest(page); };
  await foot("bookmarks", () => page.keyboard.press("Control+Meta+b"));
  await foot("shortcuts", () => page.keyboard.press("Control+Meta+s"));
  await foot("help", () => page.keyboard.press("Control+Meta+h"));
  await foot("backups", () => page.click(S.backupsButton));
  await page.setViewportSize({ width: 1000, height: 600 });
});
section("help", async () => {
  /* help: ⌃⌘H opens the panel over the entry and closes the menu, the keys in it; the down arrow scrolls it; Escape closes it, the keys back in the entry; opened again it starts at its top; a section clicked in its contents comes to the top, and the link at the last one's end, in reach with an alert standing, goes back to the help's top, the keys still in the panel */
  await page.click(S.commonplaceOpener);
  await page.keyboard.press("Control+Meta+h");
  await rest(page);
  await log("⌃⌘H over an open menu", await R.help(page));
  await page.keyboard.press("ArrowDown");
  await log("the down arrow over the help", await R.helpScrolled(page));
  await page.keyboard.press("Escape");
  await log("Escape", await R.helpOpen(page));
  await page.keyboard.press("Control+Meta+h");
  await rest(page);
  await log("the help opened again", await R.helpAtTop(page));
  await page.click(".help-links button:text-is('Blocks')", { timeout: 2000 }).catch(() => {});
  await rest(page);
  await log("Blocks clicked in its contents", await R.helpSection(page));
  await page.click(".help-links button:text-is('↑ Back to top') >> nth=-1", { timeout: 2000 }).catch(() => {});
  await rest(page);
  await log("Back to top clicked at the help’s end", await R.helpAtTop(page));
});
section("Go to toolbar", async () => {
  /* ⌃⌘G: the Go to toolbar over verse takes a line, cycles nothing on one block, marks and centres; Escape hands the caret to the row; over a book of leaves the Page box */
  await go("commonplace/Horace");
  await R.settle(page);
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await log("⌃⌘G over Horace", await R.gotoToolbar(page));
  await page.keyboard.type("3");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("3, Enter", await R.gotoToolbar(page));
  await page.keyboard.press("Enter");
  await rest(page);
  await log("Enter again on one block", await R.gotoToolbar(page));
  await page.keyboard.press("Escape");
  await rest(page);
  await log("Escape", { ...(await R.gotoToolbar(page)), caretRow: await R.caretRow(page) });
  await go("commonplace/Williams/Witchcraft%203");
  await R.settle(page);
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await log("⌃⌘G over Witchcraft", await R.gotoToolbar(page));
  await page.keyboard.type("9z");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("9z, Enter", await R.gotoToolbar(page));
  await page.keyboard.press("Meta+a");
  await page.keyboard.type("61");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("61, Enter", await R.gotoToolbar(page));
  await page.keyboard.press("Escape");
});
section("reference paste", async () => {
  /* a reference pasted as plain text into HTML mode renders as its markdown */
  await go("commonplace/Pasted");
  await page.click(S.editor);
  await R.pasteText(page, "[*Gesta*, 7 September 2026](#2026-09-07?h=blind%20cord):\n\n> blind cord");
  await rest(page);
  await log("a reference pasted", { md: await A.stored(page), ...(await R.pastedReference(page)) });
  await R.pasteText(page, "[*Gesta*](#2026-09-06?h=food%20of%20love)");
  await rest(page);
  await page.click(S.editorLink("#2026-09-06?h=food%20of%20love"));
  await R.waitEntryAndSelection(page, "2026-09-06", "food of love");
  await rest(page);
  await log("the reference link followed", await R.highlightFollowed(page));
  /* the link's passage is deep in a long entry: the jump must SCROLL to it,
     not only select it — the one-line case above never needed a scroll,
     and the jump landed at the top of Paradise Lost (found by hand); the
     format toolbar stays off, the passage is to be read in context */
  await go("commonplace/Pasted");
  await page.click(S.editor);
  await R.pasteText(page, "[*Pippa*](#bookshelf/Browning%2C%20Robert/Pippa%20Passes?h=Power%20shall%20fall%20short%20in%20or%20exceed)");
  await rest(page);
  await page.click(S.editorLink("#bookshelf/Browning%2C%20Robert/Pippa%20Passes?h=Power%20shall%20fall%20short%20in%20or%20exceed"));
  await R.waitEntryAndSelection(page, "bookshelf/Browning, Robert/Pippa Passes", "Power shall fall short in or exceed");
  await rest(page);
  await log("a link deep into a long entry followed", await R.highlightFollowed(page));
  /* a paired reference is a fence inside the quotation: its pair stands
     where a quoted paragraph's text does, its cells unwrapped */
  await go("commonplace/Pasted Pair");
  await page.click(S.editor);
  await R.pasteText(page, "[*Milton*](#2026-09-07?h=mind):\n\n> The mind is its own place\n\n[*Horace*](#commonplace/Horace?h=intemptata):\n\n> ::: verse 13\n> intemptata nites. Me tabula sacer | you shine untested. As for me, a holy\n> votiva paries indicat uvida | wall with a votive table shows that I\n> suspendisse potenti | have hung up my still dripping clothes\n> vestimenta maris deo. | to the deity who rules the sea.\n> :::");
  await settled(page);
  await log("a paired reference pasted", await R.quotedPair(page));
  /* the grow side: a longer English half typed into the quoted pair widens the entry under the caret rather than wrapping (short of the 1000px window's cap, where a wrap is the cap's — measured with a longer phrase). READ WITHIN 400ms OF THE KEYS: a reading at 700ms proved nothing about the grow; the settled reading follows it */
  const pasted = await R.quotedPair(page);
  await R.caretAfter(page, "rules the sea.", 14);
  await page.keyboard.type(" and every creature in it");
  const grew = await R.waitPairGrew(page, pasted.cols, 400, "every creature in it");   /* the whole phrase present, the row grown AND unwrapped: the first column change is an early keystroke's, and a read then caught the row mid-fit, twice */
  await log("typed into the quoted pair", { grew, ...(await R.quotedPair(page)) });
  await page.waitForTimeout(600);
  await log("typed into the quoted pair, settled", await R.quotedPair(page));
});
section("format toolbar", async () => {
  /* the format toolbar: a double-click selects a word and floats it; B bolds it; Tag moves it out */
  await go("2026-09-06");
  await wheelTo(0);
  const word = await R.wordAt(page, "music", 5);
  await page.mouse.dblclick(word.x, word.y);
  await R.waitToolbar(page);
  await rest(page);   /* the editor's own selection lands a beat after the DOM's */
  await log("a word double-clicked", await R.toolbar(page));
  await page.click(S.fmtB);
  await rest(page);
  await log("B clicked", { ...(await R.toolbar(page)), md: (await A.stored(page)).includes("**music**") });
  setAnswer("Music");
  await page.click(S.fmtTag);
  await A.waitEntry(page, "2026-09-06/Music", 5000);
  await log("Tag with Music answered", { entry: await A.entry(page), body: await A.stored(page) });
  await go("2026-09-06", 5000);
  await log("the day's text around the link", await R.textAroundLink(page, "#2026-09-06/Music"));
  setAnswer(null);
});
