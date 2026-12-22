import { section, page, A, R, S, TODAY, log, go, writeAll, cursor, winY, saidText, setAnswer, prompts, landed, rest, waitForSaid } from "./kit.ts";
import { waitShown, waitState } from "../adapters/waits.ts";
import { said, markSaid } from "../adapters/said.ts";

section("author filing", async () => {
  /* "New author…" asks the name, then where it sorts, filled with the surname first; Rename on an author with a book re-files it, the book and the link to it with it, and the corner says so */
  await newAuthorSeanMiller();
  await bookCaretHeadingS();
  await renameAuthorTyped();
  await renameAuthorFollowing();
  await reFiledBookPicture();
});
async function newAuthorSeanMiller(): Promise<void> {
  await go("2026-09-06");
  await page.click(S.bookshelfOpener);
  setAnswer(["Sean Miller", "Miller, Sean"]);
  prompts.length = 0;
  await page.click(S.newAuthor);
  await A.waitEntry(page, "bookshelf/Miller, Sean", 5000);
  await log("New author…, Sean Miller, Enter twice", { prompts: prompts.slice(), entry: await A.entry(page), stored: await A.stored(page, "bookshelf/Miller, Sean") });
  await page.click(S.bookshelfOpener);
  await log("the bookshelf lists it by its heading", await R.menu(page));
  await page.keyboard.press("Escape");
  /* + book with the caret inside the heading: refused, the author's name kept */
  await R.selectFrom(page, ["Sean Miller", 0], ["Sean Miller", 0]);
  setAnswer("Odes");
  await A.act.create(page);
  await waitForSaid(/heading/, 3000);
  await log("+ book with the caret in the heading", { corner: await saidText(), stored: await A.stored(page, "bookshelf/Miller, Sean"), book: await A.stored(page, "bookshelf/Miller, Sean/Odes") });
  /* the same in markdown mode, the caret on the heading's line */
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 3000 }, S.markdown);
}
async function bookCaretHeadingS(): Promise<void> {
  await page.evaluate((s) => { const ta = document.querySelector(s); ta.focus(); ta.setSelectionRange(3, 3); }, S.markdown);
  setAnswer("Odes");
  await A.act.create(page);
  await waitForSaid(/heading/, 3000);
  await log("+ book with the caret on the heading's line, markdown mode", { corner: await saidText(), stored: await A.stored(page, "bookshelf/Miller, Sean"), book: await A.stored(page, "bookshelf/Miller, Sean/Odes") });
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 3000 }, S.markdown, "detached");
  await R.selectFrom(page, ["Sean Miller", 11], ["Sean Miller", 11]);
  await page.keyboard.press("Enter");
  setAnswer("Odes");
  await A.act.create(page);
}
async function renameAuthorTyped(): Promise<void> {
  await A.waitEntry(page, "bookshelf/Miller, Sean/Odes", 5000);
  await page.click(S.editor);
  await page.keyboard.type("A book. ");
  await R.pastePng(page);
  await R.waitImg(page);
  await landed(page, 1500);
  await go("bookshelf/Miller%2C%20Sean", 5000);
  setAnswer("Sean Miller");
  prompts.length = 0;
  await page.click(S.renameAuthor);
  await A.waitEntry(page, "bookshelf/Sean Miller", 5000);
  await waitForSaid(/filed under/, 3000);
  await log("Rename, Sean Miller typed, Enter", { prompts: prompts.slice(), entry: await A.entry(page), corner: await saidText(), author: await A.stored(page, "bookshelf/Sean Miller"), book: await A.stored(page, "bookshelf/Sean Miller/Odes"), oldAuthor: await A.stored(page, "bookshelf/Miller, Sean"), oldBook: await A.stored(page, "bookshelf/Miller, Sean/Odes") });
  await page.click(S.bookshelfOpener);
  await log("the bookshelf after the re-file", await R.menu(page));
  await page.keyboard.press("Escape");
  await go("bookshelf/Sean%20Miller/Odes", 5000);
}
async function renameAuthorFollowing(): Promise<void> {
  await waitState(page, { name: "picture", ms: 5000 }, () => { const i = document.querySelector("#editor img"); return i && (i.naturalWidth || i.dataset.missing); });
}
async function reFiledBookPicture(): Promise<void> {
  await log("the re-filed book, its picture", { entry: await A.entry(page), md: await A.stored(page, "bookshelf/Sean Miller/Odes"), missing: await page.evaluate(() => document.querySelector("#editor img")?.dataset.missing || null), ...(await R.picture(page).catch(() => ({}))) });
}
section("replace", async () => {
  /* find and replace: ⌃⌘E in HTML mode switches to markdown mode and opens the replace toolbar, an info showing; Enter in Find steps on, Enter in Replace with replaces the outlined match and moves on, Skip moves on leaving it, Replace All replaces the rest, ⌘Z in the text undoes the All in one step, Escape closes and switches back; opened in markdown mode it stays there */
  await replaceInHtmlMode();
  await replaceInMarkdownMode();
  await escapeSwitchBackRefused();
  await entrySavedAnotherWindow();
  await savedElsewhereFollowing();
});
async function replaceInHtmlMode(): Promise<void> {
  await go("commonplace/Replaced");
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await R.setMarkdown(page, "One*-*two *-*three, and *,* four.\n\nFive*-*six.\n");
  await landed(page, 1500);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  await rest(page);
  await page.keyboard.press("Control+Meta+e");
  await rest(page);
  await log("⌃⌘E in HTML mode", { ...(await R.replaceToolbar(page)), corner: await saidText() });
  await page.keyboard.type("*-*");
  await rest(page);
  await log("*-* typed into Find", await R.replaceToolbar(page));
  await page.keyboard.press("Enter");
  await rest(page);
  await log("Enter in Find", await R.replaceToolbar(page));
  await page.click(S.replaceWith, { timeout: 2000 }).catch(() => {});
  await page.keyboard.type("-");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("Enter in Replace with", { ...(await R.replaceToolbar(page)), stored: await A.stored(page) });
  await page.click(S.replaceSkip, { timeout: 2000 }).catch(() => {});
  await rest(page);
  await log("Skip", { ...(await R.replaceToolbar(page)), stored: await A.stored(page) });
  await page.click(S.replaceAll, { timeout: 2000 }).catch(() => {});
  await rest(page);
  await log("Replace All, the rest replaced", { ...(await R.replaceToolbar(page)), stored: await A.stored(page) });
  await page.click(S.markdown, { timeout: 2000 }).catch(() => {});
  await page.keyboard.press("Meta+z");
  await rest(page);
  await log("⌘Z in the text", { ...(await R.replaceToolbar(page)), stored: await A.stored(page) });
  await page.keyboard.press("Escape");
  await rest(page);
  await log("Escape, opened in HTML mode", await R.replaceToolbar(page));
  await page.keyboard.press("Control+Meta+m");
}
async function replaceInMarkdownMode(): Promise<void> {
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await page.keyboard.press("Control+Meta+e");
  await rest(page);
  await log("⌃⌘E in markdown mode", await R.replaceToolbar(page));
  await page.keyboard.press("Escape");
  await rest(page);
  await log("Escape, opened in markdown mode", await R.replaceToolbar(page));
  /* a long entry: the layer the matches are drawn on keeps the text's line pitch to its last line, where 27.54px set it 79px low over 2,706 lines of Paradise Lost */
  await R.setMarkdown(page, Array.from({ length: 1500 }, (_, i) => "Line " + i + " of a long entry, with *-* in it and more words after it to wrap.").join("\n\n"));
  await page.keyboard.press("Control+Meta+e");
  await rest(page);
  await log("a long entry's matches", await R.replaceDrift(page));
  /* Replace All far from the end keeps the window where it was: the whole-text edit put the caret, and the window, at the entry's last line */
  { const y = await winY(); await page.click(S.replaceAll, { timeout: 2000 }).catch(() => {}); await rest(page); await log("Replace All in a long entry", { count: (await R.replaceToolbar(page)).count, kept: Math.abs((await winY()) - y) < 60 }); }
  await page.keyboard.press("Escape");
  /* a replacement holding the find: the rest are counted, not "none" */
  await R.setMarkdown(page, "cat and cat\n");
  await page.keyboard.press("Control+Meta+e");
  await rest(page);
  await page.fill("#replacefind", "cat").catch(() => {});
  await page.fill("#replacewith", "cats").catch(() => {});
  await page.click(S.replaceAll, { timeout: 2000 }).catch(() => {});
  await rest(page);
  await log("Replace All, the replacement holding the find", await R.replaceToolbar(page));
  await page.keyboard.press("Escape");
  /* a switch back the parse refuses: the cursor goes back to the text, not into the hidden Find box */
  await R.setMarkdown(page, "::: grid 2\n::: card-red\nx\n:::\n:::\n");
  await landed(page, 1500);
  await page.keyboard.press("Control+Meta+m");
}
async function escapeSwitchBackRefused(): Promise<void> {
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  await page.keyboard.press("Control+Meta+e");
  await rest(page);
  await page.fill("#replacefind", "::: card-red").catch(() => {});
  await page.fill("#replacewith", "zz").catch(() => {});
  await page.click(S.replaceAll, { timeout: 2000 }).catch(() => {});
  await rest(page);
  await page.keyboard.press("Escape");
  await rest(page);
  await log("Escape, the switch back refused", await R.replaceToolbar(page));
  await R.setMarkdown(page, "One*-*two.\n");
  await landed(page, 1500);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  /* a panel opened over the replace toolbar closes it, and switches back as Escape does */
  await page.keyboard.press("Control+Meta+e");
  await rest(page);
  await page.keyboard.press("Control+Meta+h");
  await rest(page);
  await log("⌃⌘H over the toolbar", { ...(await R.replaceToolbar(page)), help: (await R.helpOpen(page)).help });
  await page.keyboard.press("Escape");
  await rest(page);
  /* the same entry saved in another window rebuilds markdown mode under the replace toolbar: the toolbar closes, its offsets belonging to the text it was opened on, and the caret goes back to the match it stood on, not to the text's end */
  await page.keyboard.press("Control+Meta+e");
  await rest(page);
  await page.fill("#replacefind", "*-*").catch(() => {});
  /* the switch's own save lands first, or the other window's write is refused as stale */
  await landed(page, 1500);
}
async function entrySavedAnotherWindow(): Promise<void> {
  { const other = await page.context().newPage();
    await other.goto(A.url("commonplace/Replaced")); await A.waitEntry(other, "commonplace/Replaced");
    await other.click(S.editor); await other.keyboard.press("End"); await other.keyboard.type(" Seven*-*eight.");
    await landed(other, 1500);
    /* the landed write reaches this window by its tab message: waited for, so a reading never races it */
    await waitState(page, { name: "text", ms: 5000 }, () => /Seven/.test(document.querySelector("textarea.markdown")?.value || document.querySelector("#editor")?.textContent || ""));
    await rest(page);
    await log("the entry saved in another window, the toolbar open", { ...(await R.replaceToolbar(page)), text: await page.evaluate(() => document.querySelector("textarea.markdown")?.value ?? null), caret: await page.evaluate(() => document.querySelector("textarea.markdown")?.selectionStart ?? null) });
    await other.close(); }
}
async function savedElsewhereFollowing(): Promise<void> {
  await page.keyboard.press("Escape");
  if (await R.inMarkdown(page)) { await page.keyboard.press("Control+Meta+m"); await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor); }
}
section("losing nothing", async () => {
  /* what was lost and is kept now: a fence's words after its language, a picture under the code button, a selection under a paste of line breaks, page markers in a copy, a second export's report, a store that never answers */
  await fenceWordsBothViews();
  await exportPressedTwice();
  await exportPressedTwiceFollowing();
  await typedIntoEntryImport();
  await storeThatNeverAnswers();
  await addressesAsTheLoadFails();
  await dayBeforeTheLoadEnds();
});
async function fenceWordsBothViews(): Promise<void> {
  await go("commonplace/Kept");
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await R.setMarkdown(page, "```not code\nx = 1\n```\n\ncap ![](x.png) tion\n\n::: note\nin her degree ⟨8⟩ and on\n:::\n");
  await page.keyboard.press("Control+Meta+m");
  await rest(page);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await log("a fence's words after the language, through both views", { fence: await page.evaluate((s) => document.querySelector(s)?.value.split("\n")[0] ?? null, S.markdown) });
  await page.keyboard.press("Control+Meta+m");
  await rest(page);
  await landed(page, 1500);
  await R.selectBetween(page, "cap", "tion");
  await rest(page);
  await page.click(".fmt .code");
  await rest(page);
  await log("the code button over a picture", { corner: await saidText(), kept: ((await A.stored(page)) || "").includes("cap ![](x.png) tion") });
  await R.selectBetween(page, "cap", "cap");
  await R.pasteText(page, "\n\n");
  await rest(page);
  await log("line breaks pasted over a selection", { kept: ((await A.stored(page)) || "").includes("cap ![](x.png) tion") });
  await R.selectBetween(page, "in her", "and on");
  await page.keyboard.press("Meta+c");
  await rest(page);
  await log("⌘C over a page marker", { text: await R.clipboardText(page) });
  await page.hover(S.editor + " div.note");
  await rest(page);
  await page.click(S.copybtn);
  await rest(page);
  await log("a note with a page marker hover-copied", { text: await R.clipboardText(page) });
}
async function exportPressedTwice(): Promise<void> {
  /* a folder picker that answers only when told: the export stays running */
  await page.evaluate(() => { window.__pickers = 0; window.showDirectoryPicker = () => new Promise((_, reject) => { window.__pickers++; window.__pickerAbort = () => reject(new DOMException("dismissed", "AbortError")); }); });
  await page.click(".toolbtn[title^='Export every entry']");
  await rest(page);
  await page.click(".toolbtn[title^='Export every entry']");
  await rest(page);
  await log("export pressed again while one runs", { corner: await saidText(), pickers: await page.evaluate(() => window.__pickers) });
  await page.evaluate(() => window.__pickerAbort?.());
  await rest(page);
  /* an import over the entry open, typed into while it runs: the import's text stands and its tally shows; the keys go back to the text after the button */
  await go("commonplace/Typed");
  await page.click(S.editor);
  await page.keyboard.type("before the import. ");
  await landed(page, 1200);
}
async function exportPressedTwiceFollowing(): Promise<void> {
  await page.evaluate(() => {
    const file = (name: string, text: string) => ({ kind: "file", name, getFile: () => Promise.resolve(new File([text], name)) });
    const dir = (name: string, kids: unknown[]) => ({ kind: "directory", name, values: async function* () { for (const k of kids) yield k; } });
    const fillers = Array.from({ length: 1500 }, (_, i) => file("Filler " + String(i).padStart(4, "0") + ".md", "# Filler " + i + "\n"));
    /* the entry open is read only once the typing over it has saved:
       whether that save or the import's write landed first was a race */
    const held = new Promise<void>((go) => { window.__releaseTyped = go; });
    const typed = { kind: "file", name: "Typed.md", getFile: () => held.then(() => new File(["IMPORTED TEXT\n"], "Typed.md")) };
    window.showDirectoryPicker = () => Promise.resolve(dir("export", [dir("commonplace", [...fillers, typed])]));
  });
}
async function typedIntoEntryImport(): Promise<void> {
  await page.click(".toolbtn[title^='Import']");
  /* no "importing…" to wait for: the folder is read only once the typing is let through */
  await rest(page);
  const afterButton = await cursor();
  await page.click(S.editor);
  await page.keyboard.type("T0 T1 T2 ");
  await landed(page, 1200);
  await page.evaluate(() => window.__releaseTyped());
  await waitForSaid(/(?:^|· )imported /, 30000);
  const tally = await saidText();
  await landed(page, 1000);
  await log("typed into an entry an import overwrites", { afterButton, text: await page.evaluate(textStart, S.editor), corner: tally });
}
const textStart = (e: string): string => (document.querySelector(e)?.textContent || "").slice(0, 40);
async function storeThatNeverAnswers(): Promise<void> {
  /* a page of its own, the persist call watched from before the app's first line */
  const hung = await page.context().newPage();
  await hung.addInitScript(() => { const s = navigator.storage; const own = s.persist.bind(s); s.persist = () => { window.__persistAsked = true; return own(); }; });
  await hung.goto(A.url("commonplace/Horace", "warm=hang"));
  await hung.clock.fastForward(8500);
  await rest(hung);
  await log("a store that never answers", await hung.evaluate((c) => ({ corner: document.querySelector(c)?.textContent || "", persistAsked: !!window.__persistAsked }), S.corner));
  await hung.close();
}
/* the whole read refused, a single row still answering: a blocked or
   half-read store */
const refuseWholeRead = (): void => {
  for (const own of ["getAll", "openCursor"] as const) IDBObjectStore.prototype[own] = () => { throw new DOMException("not read", "UnknownError"); };
};
async function addressesAsTheLoadFails(): Promise<void> {
  const failing = await page.context().newPage();
  await failing.addInitScript(refuseWholeRead);
  const shown = async () => ({ entry: await A.entry(failing), address: await failing.evaluate(() => decodeURIComponent(location.hash)), said: await said(failing) });
  const failed = () => waitState(failing, { name: "the load failed", ms: 8000 }, () => String(window.__published("store")).startsWith("failed"));
  const follow = async (hash: string): Promise<void> => { await markSaid(failing); await failing.evaluate((h) => { location.hash = h; }, hash); await rest(failing); };
  await failing.goto(A.url("commonplace/Horace", "warm=slow"));
  await A.waitEntry(failing, "commonplace/Horace", 5000);
  await follow("#commonplace/No Such Page");
  await failed();
  await rest(failing);
  await log("a link waiting as the load failed", await shown());
  await follow("#commonplace/Horace");
  await follow("#bookshelf/Browning, Robert/Pippa Passes");
  await log("a link followed once the load failed", await shown());
  await follow("#bookshelf/Nobody, At All");
  await log("a link to an author with no row, once the load failed", await shown());
  await failing.goto("about:blank");
  await failing.goto(A.url("2026-09-05/No Such Tag"));
  await failed();
  await rest(failing);
  await log("launched at a tag with no row, the load failing", await shown());
  await failing.goto("about:blank");
  await writeAll({ [TODAY]: "Today's own words." });
  await failing.goto(A.url("search?q=sister&in=everything"));
  await failed();
  await follow("#bookshelf/Nobody, At All");
  await log("a refusal from the results page, the load failed", { text: await failing.evaluate(textStart, S.editor), said: await said(failing) });
  await failing.close();
}
/* a day holding text, followed to while the whole read is held: shown, left
   untouched, and typed into */
async function dayBeforeTheLoadEnds(): Promise<void> {
  const DAY = "2026-08-30", text = "A day already written.";
  const followed = async (): Promise<void> => {
    /* as a save writes it, with no line break at the end: one there was taken
       off by the save of a page closing, which lands or not */
    await writeAll({ [DAY]: text });
    await page.goto("about:blank");
    await page.goto(A.url("commonplace/Horace", "warm=slow"));
    await A.waitEntry(page, "commonplace/Horace", 5000);
    await page.evaluate((d) => { location.hash = "#" + d; }, DAY);
    await A.waitEntry(page, DAY, 5000);
  };
  const leftThenStored = async (): Promise<string | null> => {
    await page.goto("about:blank");
    await go("commonplace/Horace");
    return A.stored(page, DAY);
  };
  await followed();
  const shown = await page.evaluate(textStart, S.editor);
  await A.waitWarm(page);
  await log("a day followed before the load ends", { shown, left: await leftThenStored() });
  await followed();
  await R.caretAfter(page, text, text.length);
  await page.keyboard.type(" More.");
  await A.waitWarm(page);
  await landed(page, 1500);
  await log("typed into a day followed before the load ends", { stored: await leftThenStored() });
}
