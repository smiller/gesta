import { section, laid, settled, page, ctx, A, R, S, log, go, write, winY, saidText, wheelTo, setAnswer, STANZA_SEEDS, searchFor, searchAnswered, rest, openGotoRow, seed, landed, writeAll } from "./kit.ts";
import { expected, waitShown, waitState } from "../adapters/waits.ts";

section("markdown mode", async () => {
  /* markdown mode: ⌃⌘M over the day, the caret carried across by its count, an edit in markdown mode landing */
  await markdownModeOpening();
  await markdownModeFollowing();
  await switchViews();
  await wordCountInMarkdownMode();
});
async function markdownModeOpening(): Promise<void> {
  await go("2026-09-06");
  /* the editor reads the DOM selection when the browser's selectionchange
     reaches it: waited for, not a fixed beat — a 100 ms beat left the caret
     at the top on one run in three, and again under a busy machine */
  /* and only while the editor holds focus, and not in the beat after it set
     the selection itself, when it puts its own back: under a busy machine
     the caret was carried from the top with "food of love" selected on
     screen, so it is placed until it stays */
  await waitState(page, { name: "focus", ms: 2000 }, (ed) => document.querySelector(ed)?.contains(document.activeElement), S.editor);
}
async function markdownModeFollowing(): Promise<void> {
  for (let tries = 0; tries < 3; tries++) {
    await A.watchSelection(page);
    await R.caretBefore(page, "food of love");
    await A.selectionMoved(page, 2000);
    await rest(page);
    await rest(page);
    if (await page.evaluate(() => { const s = document.getSelection(); return !!s.anchorNode?.textContent.slice(s.anchorOffset).startsWith("food of love"); })) break;
  }
}
async function switchViews(): Promise<void> {
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await log("⌃⌘M", await R.markdownMode(page, await A.stored(page)));
  await page.keyboard.type("FOOD ");
  await page.keyboard.press("Tab");
  await landed(page, 1500);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  await log("⌃⌘M back", await R.markdownBack(page));
  /* the caret moved in markdown mode without an edit: back, it stands where it was moved to, not where it came from */
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await R.markdownCaretTo(page, "play on");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  await rest(page);
  await log("the caret moved in markdown mode, ⌃⌘M back", await R.markdownBack(page));
  await wheelTo(0);
  await page.click(S.editorFirst);
  await rest(page);   /* the click's caret is read a beat later, as the section's first caret is: a chord at once switched with the caret before the click */
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await rest(page);
  await log("⌃⌘M from the top", { y: await winY() });
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  await page.click(S.editorFirst);
  await wheelTo(600);
  const away = await winY();
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await rest(page);
  /* within two lines, not to the top or to the caret: the switch carries the text at the window's top, and the pixel offset follows the other view's layout */
  await log("⌃⌘M scrolled away from the caret", { stayed: Math.abs((await winY()) - away) < 60 });
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  await rest(page);
  await log("⌃⌘M back, still scrolled away", { stayed: Math.abs((await winY()) - away) < 60 });
  await page.keyboard.press("Control+Meta+w");
  await rest(page);
  await log("⌃⌘W in HTML mode", { corner: await saidText() });
  await page.keyboard.press("Control+Meta+m");
}
async function wordCountInMarkdownMode(): Promise<void> {
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await page.keyboard.press("Control+Meta+w");
  await rest(page);
  await log("⌃⌘W in markdown mode", { corner: await saidText() });
  /* the search row closed in markdown mode: the keys go back to the text */
  await page.keyboard.press("Control+Meta+k");
  await rest(page);
  await page.keyboard.press("Escape");
  await rest(page);
  await log("⌃⌘K, then Escape, in markdown mode", {});
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
}
section("go to", async () => {
  /* the Go to row: opened on a day, a year pick refilling the months, a day pick navigating; on a book, the chain and the sentinel */
  await go("2026-09-06");
  await openGotoRow(page);
  await rest(page);
  await log("the Go to row on a day", await R.goto(page));
  await page.selectOption(S.gotoDay, "05");
  await A.waitEntry(page, "2026-09-05", 5000);
  await log("a day picked", { entry: await A.entry(page), open: await R.gotoOpen(page) });
  await go("bookshelf/Browning,%20Robert/Pippa%20Passes");
  await openGotoRow(page);
  await rest(page);
  await log("the Go to row on a book", await R.goto(page));
  await page.selectOption(S.gotoDestination, "");
  await rest(page);
  await log("Journal picked from the book", (await R.goto(page)).selects);
  await page.keyboard.press("Escape");
  await log("Escape", await R.goto(page));
});
/* an author of 24 titles: three Doctors and the stories under them */
const DOCTORS: Record<string, string[]> = {
  "Seventh Doctor": ["25-1 Remembrance of the Daleks", "25-3 Silver Nemesis", "26-4 Survival"],
  "Ninth Doctor": ["27-6 Dalek"],
  "Eleventh Doctor": ["33-11 Nightmare in Silver", ...Array.from({ length: 16 }, (_, i) => "34-" + (i + 1) + " Story " + (i + 1))],
};
const titled = (name: string): string => "# " + name.replace(/^[\d-]+ /, "") + "\n\ntext\n";
const linkTo = (path: string, names: string[]): string => names.map((n) => "- [" + n + "](#bookshelf/" + encodeURI(path + "/" + n) + ")").join("\n");
const AUTHOR_SEEDS: Record<string, string> = {
  "bookshelf/Doctor Who": "# Doctor Who\n\n" + linkTo("Doctor Who", Object.keys(DOCTORS)) + "\n",
  ...Object.fromEntries(Object.entries(DOCTORS).map(([d, ss]) => ["bookshelf/Doctor Who/" + d, "# " + d + "\n\n" + linkTo("Doctor Who/" + d, ss) + "\n"])),
  ...Object.fromEntries(Object.entries(DOCTORS).flatMap(([d, ss]) => ss.map((s) => ["bookshelf/Doctor Who/" + d + "/" + s, titled(s)]))),
};
const titleBox = () => page.evaluate(() => ({ box: window.__published("titleBox"), focus: document.activeElement?.getAttribute("aria-label") ?? null, open: !!document.querySelector(".page-goto")?.open }));
section("title box", async () => {
  /* the Go to row's Title box: ⌃⌘O and ⌃⌘J's third press into it on an
     author of more than twenty titles, the matches, the keys, a narrowed
     book page, a changed Destination, a click outside, and none on a
     commonplace */
  await writeAll(AUTHOR_SEEDS);
  await go("bookshelf/Doctor%20Who");
  await page.keyboard.press("Control+Meta+o");
  await rest(page);
  await log("⌃⌘O on the author", await titleBox());
  await page.keyboard.press("Escape");
  await rest(page);
  await openGotoRow(page);
  await rest(page);
  await log("⌃⌘J three times on the author", await titleBox());
  await page.keyboard.type("sil");
  await rest(page);
  await log("sil typed", await titleBox());
  await page.keyboard.press("ArrowDown");
  await rest(page);
  await log("↓", await titleBox());
  await page.keyboard.press("ArrowDown");
  await rest(page);
  await log("↓ again, round to the first", await titleBox());
  await page.keyboard.press("Enter");
  await A.waitEntry(page, "bookshelf/Doctor Who/Seventh Doctor/25-3 Silver Nemesis", 5000);
  await log("Enter", { entry: await A.entry(page), ...(await titleBox()) });
  await go("bookshelf/Doctor%20Who/Seventh%20Doctor");
  await openGotoRow(page);
  await rest(page);
  await page.keyboard.type("dal");
  await rest(page);
  await log("dal on the Seventh Doctor's page", await titleBox());
  await page.click(S.editor);
  await rest(page);
  await log("a click outside the row", await titleBox());
  await page.keyboard.press("Control+Meta+o");
  await rest(page);
  await log("⌃⌘O with the row open", await titleBox());
  await page.keyboard.press("Escape");
  await go("bookshelf/Doctor%20Who");
  await openGotoRow(page);
  await rest(page);
  await page.keyboard.type("dalek");
  await rest(page);
  await page.locator(".title-results li.hit").nth(1).click();
  await A.waitEntry(page, "bookshelf/Doctor Who/Ninth Doctor/27-6 Dalek", 5000);
  await log("the second match clicked", { entry: await A.entry(page), ...(await titleBox()) });
  await go("bookshelf/Doctor%20Who");
  await openGotoRow(page);
  await rest(page);
  await page.selectOption(S.gotoDestination, "Boethius");
  await rest(page);
  await log("the Destination changed to an author of few titles", await titleBox());
  await page.keyboard.press("Escape");
  await go("commonplace/Horace");
  await openGotoRow(page);
  await rest(page);
  await log("a commonplace", await titleBox());
  await page.keyboard.press("Escape");
  await rest(page);
  await page.keyboard.press("Control+Meta+o");
  await rest(page);
  await log("⌃⌘O on a commonplace", await titleBox());
});
section("sub-entries", async () => {
  /* the sub-entries: the dialogs answered by the harness; the day holding
     one already, Music, linked from its text, so a delete leaves a tag */
  await A.foreignWrite(page, "2026-09-06/Music", "**music**\n");
  await A.foreignWrite(page, "2026-09-06", (await A.stored(page, "2026-09-06")) + "\n[Music](#2026-09-06/Music)\n");
  await go("2026-09-06");
  await log("the masthead over the day after the rows closed", await laid(R.rowsClosed));
  /* the link goes in at the caret: the click's caret is the editor's only
     once its selectionchange has reached it. ⌘↓ takes it to the body's end;
     End moves no caret on a Mac, and the click alone left it mid-heading,
     the link splitting a word, once the heading ran past the click's point */
  await A.watchSelection(page);
  await page.click(S.editorFirst);
  await rest(page);
  /* a click onto the caret already there moves nothing, and was waited on two seconds */
  if (!(await page.evaluate(() => window.__selUnmoved()))) await A.selectionMoved(page, 2000);
  await page.keyboard.press("Meta+ArrowDown");
  await rest(page);
  await log("a day's tools", await R.tools(page));
  setAnswer("Ideas");
  await A.act.create(page);
  await A.waitEntry(page, "2026-09-06/Ideas", 5000);
  await A.act.createOnLeaf(page);
  await log("⌃⌘N on the tagged entry", { text: await saidText() });
  await log("⌃⌘N, Ideas typed", { entry: await A.entry(page), crumb: await R.crumb(page), tools: await R.tools(page) });
  await go("2026-09-06", 5000);
  await log("the day's body ends with the link, its tag bar lists it", { link: await R.lastLink(page), tags: await R.tags(page) });
  await page.click(S.tagbarLink("#2026-09-06/Ideas"));
  await A.waitEntry(page, "2026-09-06/Ideas", 5000);
  setAnswer("Plans");
  await page.click(S.renameButton);
  await A.waitEntry(page, "2026-09-06/Plans", 5000);
  await rest(page);
  await log("renamed to Plans", { entry: await A.entry(page), hash: page.url().split("#")[1], hostLink: /\[Plans\]\(#2026-09-06\/Plans\)/.test(await A.stored(page, "2026-09-06")) });
  await page.goto(A.url("2026-09-06"));
  await R.waitLink(page, "#2026-09-06/Plans");
  await log("the host's link followed", await R.lastLink(page));
  await page.click(S.tagbarLink("#2026-09-06/Plans"));
  await A.waitEntry(page, "2026-09-06/Plans", 5000);
  await page.click(S.deleteButton);
  await R.waitLinkGone(page, "#2026-09-06/Plans");
  await log("deleted: back on the day, its link gone, the other tag left", { entry: await A.entry(page), links: await R.links(page), tags: await R.tags(page) });
  setAnswer(null);
});
section("list", async () => {
  await go("commonplace/Brand%20New");
  await page.click(S.editor);
  await page.keyboard.type("- one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("two");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.keyboard.type("three");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await rest(page);
  const listSaid = await saidText();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.type("```");
  await page.keyboard.press("Enter");
  await page.keyboard.type("code line");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.type("after the block");
  await rest(page);
  await log("a code block typed, Enter twice out of it", { md: await A.stored(page) });
  await log("a list typed: bullet, Enter, Tab, Enter, Shift-Tab twice", { md: await A.stored(page), text: listSaid });
  await log("the gap between the two outer items, and a line's height", await laid(R.listGaps));
});
/* ⌃⌘K on a book, a commonplace and a journal day: the row opens on the
   entry's own scope, widens (the commonplace and the day through Journal and
   Commonplaces) to Everything, then closes */
const searchShown = () => page.evaluate(() => ({ open: !!document.querySelector<HTMLDetailsElement>(".page-search")?.open, scope: document.querySelector<HTMLSelectElement>(".page-search select")?.selectedOptions[0]?.textContent ?? null, inBox: !!document.activeElement?.classList.contains("search-input") }));
/* in the page: the row as `w` says, open with the focus in its box, on
   Everything, or closed */
const rowIs = (w: string): boolean => {
  const d = document.querySelector<HTMLDetailsElement>(".page-search")!;
  if (w === "closed") return !d.open;
  const inBox = document.activeElement === d.querySelector(".search-input"), scope = d.querySelector("select")!.selectedOptions[0].textContent;
  return d.open && inBox && (w === "open" || scope === w);
};
async function pressK(want: string): Promise<Awaited<ReturnType<typeof searchShown>>> {
  await page.keyboard.press("Control+Meta+k");
  await waitState(page, { name: "search row", ms: 2000 }, rowIs, want);
  return searchShown();
}
async function searchWidened(): Promise<void> {
  const ways: [string, string[]][] = [["bookshelf/Boethius/Consolatio", ["Everything"]], ["commonplace/Horace", ["Journal and Commonplaces", "Everything"]], ["2026-09-06", ["Journal and Commonplaces", "Everything"]]];
  for (const [hash, widening] of ways) {
    await go(hash);
    const presses = [await pressK("open")];
    for (const w of widening) presses.push(await pressK(w));
    presses.push(await pressK("closed"));
    await log("⌃⌘K " + presses.length + " times on " + decodeURIComponent(hash), { presses });
  }
}
section("search", async () => {
  await searchWidened();
  await go("commonplace/Links");
  await page.keyboard.press("Control+Meta+k");
  await rest(page);
  await log("⌃⌘K", await R.search(page));
  await page.selectOption(S.searchScope, { label: "Everything" });
  await page.keyboard.type("sister");
  await searchAnswered(page);
  await log("typed sister", await R.search(page));
  await page.keyboard.press("ArrowDown");
  await log("after ↓", (await R.search(page)).rows.filter((r) => r.includes("active")));
  await page.keyboard.press("Enter");
  await R.waitSelection(page, "sister");
  await log("Enter", { entry: await A.entry(page), selected: await R.selectionText(page), open: await R.searchOpen(page) });
  await page.keyboard.press("Control+Meta+k");
  await rest(page);
  await page.selectOption(S.searchScope, { label: "Journal" });
  await page.keyboard.type("blackamoor");
  await searchAnswered(page);
  await page.keyboard.press("Enter");
  await R.waitSelection(page, "blackamoor");
  await log("a jump to a hit in the entry already open", { entry: await A.entry(page), selected: await R.selectionText(page), open: await R.searchOpen(page) });
});
/* the results page: what the search row publishes, where the address stands, the masthead and whether the entry is drawn */
const resultsPageNow = () => page.evaluate(() => {
  const s = window.__published("search");
  return { hash: decodeURIComponent(location.hash), page: s?.page, open: s?.open, answered: s?.answered, rows: s?.rows, active: s?.active, crumb: document.querySelector(".datelabel")?.textContent.replace(/\s+/g, " ").trim(), entryDrawn: !!document.querySelector("#editor")?.getClientRects().length };
});
/* up once the Search box holds the focus, which it takes back some 5ms after
   the page is drawn: a reading between the two finds no cursor */
const resultsPageUp = (up: boolean) => waitState(page, { name: "results page", ms: 8000 }, (up) => { const s = window.__published("search"); return !!s && s.page === up && (!up || (s.answered !== null && !!document.activeElement?.matches(".search-input"))); }, up);
const newTabAt = async (press: () => Promise<void>): Promise<string | null> => {
  const tabs: { url(): string; close(): Promise<void> }[] = [];
  const came = expected("new tab", 5000, (ms) => ctx.waitForEvent("page", { timeout: ms }).then((p) => { tabs.push(p); }));
  await press();
  await came;
  const tab = tabs[0];
  if (!tab) return null;
  const at = decodeURIComponent(tab.url().split("#")[1] ?? "");
  await tab.close();
  return at;
};
section("search results page", async () => {
  await go("commonplace/Links");
  await page.keyboard.press("Control+Meta+k");
  await rest(page);
  await page.selectOption(S.searchScope, { label: "Everything" });
  await page.keyboard.type("sister");
  await searchAnswered(page);
  await log("the results list's count line", await page.evaluate(() => { const a = document.querySelector(".search-results li.count a"); return { link: a?.textContent, href: decodeURIComponent(a?.getAttribute("href") ?? "") }; }));
  await log("⌃⌘A from the results list", { newTab: await newTabAt(() => page.keyboard.press("Control+Meta+a")) });
  await page.click(".search-results li.count a");
  await resultsPageUp(true);
  await log("Open as a page", await resultsPageNow());
  await page.keyboard.press("ArrowDown");
  await log("⌘-Enter on the second row", { newTab: await newTabAt(() => page.keyboard.press("Meta+Enter")), ...(await resultsPageNow()) });
  await log("⌃⌘Enter on the second row", { newTab: await newTabAt(() => page.keyboard.press("Control+Meta+Enter")) });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+Meta+g");
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("Escape, ⌃⌘G and ⌃⌘R on the page", { ...(await resultsPageNow()), gotoToolbar: await page.evaluate(() => !!document.querySelector(".goto-toolbar:not([hidden])")) });
  await page.keyboard.press("Enter");
  await resultsPageUp(false);
  await R.waitSelection(page, "sister");
  await log("Enter on the second row", { ...(await resultsPageNow()), entry: await A.entry(page), selected: await R.selectionText(page) });
  await page.goBack();
  await resultsPageUp(true);
  await waitState(page, { name: "search box focused", ms: 5000 }, () => document.activeElement?.classList.contains("search-input") ?? false);
  await log("Back", await resultsPageNow());
  await page.goto("about:blank");
  await page.goto(A.url("search?q=sister&in=journal"));
  await resultsPageUp(true);
  await log("the page's address opened afresh", await resultsPageNow());
  /* a book's scope is listed only once the load ends: the address opened afresh keeps it */
  await page.selectOption(S.searchScope, { label: "Williams" });
  await searchAnswered(page);
  const williams = await page.evaluate(() => location.hash.slice(1));
  await page.goto("about:blank");
  await page.goto(A.url(williams));
  await resultsPageUp(true);
  await rest(page);
  await log("a book's scope opened afresh", { scope: await page.evaluate(() => (document.querySelector(".page-search select") as unknown as HTMLSelectElement).selectedOptions[0]?.textContent), ...(await resultsPageNow()) });
  await log("⌃⌘O on the page under a book", await gotoRowOpened());
  await page.goto("about:blank");
  await page.goto(A.url("search?q=sister&in=everything"));
  await resultsPageUp(true);
  await rest(page);
  await log("⌃⌘O on the page under Everything", await gotoRowOpened());
  await go("commonplace/Links");
  await page.keyboard.press("Control+Meta+k");
  await rest(page);
  await page.selectOption(S.searchScope, { label: "Everything" });
  await page.keyboard.type("sister");
  await searchAnswered(page);
  await page.click(".search-results li.count a");
  await resultsPageUp(true);
  await rest(page);
  await log("⌃⌘O on the page reached from an entry", await gotoRowOpened());
});
/* each dropdown's chosen row, "— go to —" where none is */
const gotoRowOpened = async () => {
  await page.keyboard.press("Control+Meta+o");
  await waitState(page, { name: "go to row focused", ms: 5000 }, () => !!document.activeElement?.closest(".page-goto[open]"));
  return { chosen: await page.evaluate(() => [...document.querySelectorAll(".page-goto select")].map((s) => (s as unknown as HTMLSelectElement).selectedOptions[0]?.textContent)), ...(await resultsPageNow()) };
};
/* a quotation with other punctuation, a spelling and a clause left out: Sayers's words for Browne's */
const BROWNE_26 = "# Religio Medici, 2.6\n\nI love him so much that I should be content to want him; and if I have not loved him at all: when I am from him, I am dead till I be with him; when I am with him, I am not satisfied, but would still be nearer him. United souls are not satisfied with imbraces, but desire to be truly each other.\n";
const SAYERS = "When I am from him, I am dead till I be with him. United souls are not satisfied with embraces";
const closeAnswered = (q: string) => waitState(page, { name: "close matches", ms: 15000 }, (q) => { const s = window.__published("search"); return s?.answered === q && s.close === "answered"; }, q);
const closeRows = () => page.evaluate(() => ({
  count: window.__published("search")?.count,
  rows: [...document.querySelectorAll(".search-results li.hit, .search-results li.divider, .results-page h2, .results-page li.hit")].map((li) => li.classList.contains("divider") ? "— " + li.textContent.slice(0, 13) : li.tagName === "H2" ? "## " + li.textContent : li.querySelector(".where")?.textContent + ": " + [...li.querySelectorAll("mark")].map((m) => m.textContent).join(" ")),
}));
section("close matches", async () => {
  await seed({ "bookshelf/Browne, Thomas": "# Sir Thomas Browne\n", "bookshelf/Browne, Thomas/Religio Medici": "# Religio Medici\n", "bookshelf/Browne, Thomas/Religio Medici/2.6": BROWNE_26, "commonplace/Sayers": "# Sayers\n\nShe quotes him: " + SAYERS + ".\n" });
  await go("commonplace/Sayers");
  await page.keyboard.press("Control+Meta+k");
  await rest(page);
  await page.selectOption(S.searchScope, { label: "Everything" });
  await page.locator(".search-input").fill(SAYERS);
  await closeAnswered(SAYERS);
  await log("Sayers's words, Everything", await closeRows());
  await page.locator(".search-input").fill("United souls");
  await searchAnswered(page);
  await rest(page);
  await log("two words: no close matches asked", { close: await page.evaluate(() => window.__published("search")?.close), ...(await closeRows()) });
  await page.locator(".search-input").fill(SAYERS);
  await closeAnswered(SAYERS);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await R.waitSelection(page, "when i am from him, i am dead till i be with him; when i am with him, i am not satisfied, but would still be nearer him. united souls are not satisfied with imbraces");
  await log("Enter on the close row", { entry: await A.entry(page), selected: await R.selectionText(page) });
  await page.goto("about:blank");
  await page.goto(A.url("search?q=" + encodeURIComponent(SAYERS) + "&in=everything"));
  await resultsPageUp(true);
  await closeAnswered(SAYERS);
  await log("as a page", await closeRows());
});
const countStands = (list = ".search-results") => page.evaluate((list) => {
  const ul = document.querySelector(list)!, at = (sel: string) => ul.querySelector(sel)!.getBoundingClientRect();
  const u = ul.getBoundingClientRect(), c = at("li.count"), a = at("li.hit.active");
  return { count: ul.querySelector("li.count")!.textContent, countAtTop: Math.abs(c.top - u.top) < 1, activeInView: a.top >= c.bottom - 1 && a.bottom <= u.bottom + 1, scrolled: ul.scrollTop > 0 };
}, list);
const odes = Array.from({ length: 40 }, (_, i) => "Ode " + (i + 1));
const QUINQUE = {
  "bookshelf/Quinque": "# Quinque\n\n" + odes.map((o) => "- [" + o + "](#bookshelf/Quinque/" + encodeURI(o) + ")").join("\n") + "\n",
  ...Object.fromEntries(odes.map((o) => ["bookshelf/Quinque/" + o, "# " + o + "\n\ntext\n"])),
};
const titleTyped = async (q: string) => {
  await page.locator(".title-input").fill(q);
  await waitState(page, { name: "title box", ms: 5000 }, (q) => window.__published("titleBox")?.query === q, q);
};
/* a section that exists to check layout: the results list's rows under its pinned count */
section("results list layout", async () => {
  const lines = Array.from({ length: 40 }, (_, i) => "Line " + (i + 1) + " names the quincunx.").join("\n\n");
  await seed({ "commonplace/Quincunx": "# Rows\n\n" + lines + "\n", ...QUINQUE });
  await go("commonplace/Quincunx");
  await page.keyboard.press("Control+Meta+k");
  await rest(page);
  await page.selectOption(S.searchScope, { label: "Everything" });
  await page.keyboard.type("quincunx");
  await searchAnswered(page);
  await log("typed quincunx", await countStands());
  for (let i = 0; i < 25; i++) await page.keyboard.press("ArrowDown");
  await log("↓ 25 times", await countStands());
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowUp");
  await log("walked back up under the count", await countStands());
  await page.locator(".search-input").fill("names the");
  await searchAnswered(page);
  await page.evaluate(() => { document.querySelector(".search-results")!.scrollTop = 600; });
  await page.locator(".search-input").fill("the quincunx");
  await searchAnswered(page);
  await log("a new answer after a scroll", await countStands());
  await go("bookshelf/Quinque");
  await page.keyboard.press("Control+Meta+o");
  await titleTyped("o");
  for (let i = 0; i < 25; i++) await page.keyboard.press("ArrowDown");
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowUp");
  await log("the Title box walked back up under its count", await countStands(".title-results"));
  await titleTyped("");
  await titleTyped("o");
  await page.evaluate(() => { document.querySelector(".title-results")!.scrollTop = 600; });
  await titleTyped("od");
  await log("the Title box's new answer after a scroll", await countStands(".title-results"));
});
section("walk", async () => {
  /* the walk over a book whose index alternates prose and verse follows the index, not the alphabet */
  await go("bookshelf/Boethius/Consolatio/3pr1");
  await page.keyboard.press("Control+Meta+.");
  await R.waitEntryNot(page, "bookshelf/Boethius/Consolatio/3pr1");
  await rest(page);   /* a selection left on the last entry keeps the format toolbar up one frame into this one (MEASURED, 10 ms) */
  await log("⌃⌘. from 3pr1 over an index of 3pr1, 3m1, 3pr2", { entry: await A.entry(page) });
  await page.keyboard.press("Control+Meta+.");
  await A.waitEntry(page, "bookshelf/Boethius/Consolatio/3pr2", 5000);
  await log("⌃⌘. again", { entry: await A.entry(page) });
  await page.keyboard.press("Control+Meta+,");
  await A.waitEntry(page, "bookshelf/Boethius/Consolatio/3m1", 5000);
  await log("⌃⌘, back", { entry: await A.entry(page) });
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await page.keyboard.press("Control+Meta+.");
  await A.waitEntry(page, "bookshelf/Boethius/Consolatio/3pr2", 5000);
  await rest(page);
  await log("⌃⌘M, then ⌃⌘.", { entry: await A.entry(page), markdown: await R.inMarkdown(page) });
});
section("stanza", async () => {
  /* the Faerie Queene's stanzas, each a `::: stanza N` fence — the number drawn in its own column at every interval, the crumb the canto's key, ⌃⌘R across a stanza gap referring to 1.1.1.3–2.1 and quoting both, ⌃⌘G asking by a Stanza box and a Line box */
  await seed(STANZA_SEEDS);
  await go("bookshelf/Spenser%2C%20Edmund/The%20Faerie%20Queene/1.1");
  await R.settle(page);
  await log("a canto opened", { ...(await R.stanzas(page)), crumb: (await R.masthead(page)).crumb, title: (await R.masthead(page)).title });
  await R.selectBetween(page, "bloudie Crosse", "bloudie Crosse");
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R on a line", { lines: await R.clipboardLines(page) });
  await R.selectBetween(page, "deepe wounds", "bloudie Crosse");
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R across a stanza gap", { lines: await R.clipboardLines(page) });
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await page.keyboard.type("2");
  await page.keyboard.press("Tab");
  await page.keyboard.type("1");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G stanza 2, line 1", { ...(await R.gotoToolbar(page)), landedText: await R.landedText(page) });
  await page.keyboard.press("Meta+a");
  await page.keyboard.type("9");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G stanza 2, line 9", await R.gotoToolbar(page));
  await page.keyboard.press("Meta+a");
  await page.keyboard.type("3");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Meta+a");
  await page.keyboard.type("ii");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G stanza ii, line 3", { ...(await R.gotoToolbar(page)), landedText: await R.landedText(page) });
  await page.keyboard.press("Meta+a");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G line 3, no stanza", await R.gotoToolbar(page));
  await page.keyboard.press("Escape");
});
section("a blank row", async () => {
  /* a blank row between stanzas is an empty line: clicked, the caret drawn on it, no box and no format toolbar, and not drawn once the search row has the focus; typed into, it becomes the line typed, a quotation mark curled as in any line; Backspace takes it out, the caret at the end of the line above */
  await go("2026-09-06");
  await R.settle(page);
  /* the locator's click, which waits for the row to stop moving: an arrival's
     restored place scrolled it between a position read and a click */
  await clickBlank();
  await log("a blank row clicked", await R.blankRow(page));
  await searchFor(page, "");
  await rest(page);
  await log("the search row opened over it", await R.blankRow(page));
  await page.keyboard.press("Escape");
  await rest(page);
  await clickBlank();
  await page.keyboard.press("Backspace");
  await rest(page);
  await log("Backspace on the blank row", await R.blankRow(page));
  await page.keyboard.press("Meta+z");
  await rest(page);
  await clickBlank();
  await page.keyboard.type("x");
  await rest(page);
  await log("x typed on the blank row", await R.blankRow(page));
  await page.keyboard.press("Meta+z");
  await rest(page);
  await clickBlank();
  await page.keyboard.type("\"");
  await rest(page);
  await log("a quotation mark typed on the blank row", await R.blankRow(page));
  await page.keyboard.press("Meta+z");
  await rest(page);
});
const clickBlank = async () => { const g = page.locator(S.editor + " .vgap").first(); const b = await g.boundingBox(); await g.click({ position: { x: 60, y: b.height / 2 } }); await rest(page); };
section("the switch carries the text", async () => {
  /* ⌃⌘M carries the TEXT at the window's top across the switch, not its pixel offset: a long canto switched at its middle and at its end */
  await switchCarriesTextOpening();
  await switchPlaceRemembered();
  await switchFrom20pxDown();
  await caretSeenMarkdownM();
});
async function switchCarriesTextOpening(): Promise<void> {
  const canto = Array.from({ length: 40 }, (_, k) => "::: stanza " + (k + 1) + "\n" + Array.from({ length: 9 }, (_, j) => "Stanza " + (k + 1) + ", line " + (j + 1) + ", set down to fill the measure").join("\n") + "\n:::").join("\n\n") + "\n";
  await go("commonplace/Long%20Canto");
  await page.click(S.editor);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await R.setMarkdown(page, canto);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  await page.waitForTimeout(600);
  await wheelTo(0);
  await page.click(S.editorFirst);
}
async function switchPlaceRemembered(): Promise<void> {
  for (const [label, where] of [["a long canto switched at its middle", 0.5], ["a long canto switched at its end", 1]] as [string, number][]) {
    await wheelTo(Math.round((await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)) * where));
    const html = await R.topStanza(page), htmlEnd = await R.lastStanzaShowing(page);
    await page.keyboard.press("Control+Meta+m");
    await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
    await rest(page);
    const markdown = await R.topStanza(page), markdownEnd = await R.lastStanzaShowing(page);
    await page.keyboard.press("Control+Meta+m");
    await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
    await rest(page);
    /* at the end markdown mode, the shorter, stops at its own foot: the last stanza showing in both, not one stanza at both tops */
    await log(label, where < 1 ? { html, markdown, back: await R.topStanza(page) } : { html: htmlEnd, markdown: markdownEnd, back: await R.lastStanzaShowing(page) });
    if (where < 1) {
      await log("the switch's place remembered", { matches: await page.evaluate((k) => { try { const r = JSON.parse(localStorage.getItem(k) || "[]").find((x: { key: string }) => x.key === "commonplace/Long Canto"); return !!r && Math.abs(r.y - scrollY) < 3; } catch { return null; } }, A.ns + "places") });
      /* the page grows above the text just set, as a picture resolving does: the switch's place is held like an arrival's */
      await page.evaluate((s) => { document.querySelector(s).style.paddingTop = "400px"; }, S.editor);
      await rest(page);
      await log("⌃⌘M back, then 400px grown above", { top: await R.topStanza(page) });
      await page.evaluate((s) => { document.querySelector(s).style.paddingTop = ""; }, S.editor);
      await rest(page);
    }
  }
}
async function switchFrom20pxDown(): Promise<void> {
  await wheelTo(20);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await rest(page);
  const nearTop = await winY();
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  await rest(page);
  await log("⌃⌘M from 20px down", { markdown: nearTop, back: await winY() });
  /* a caret placed low in the window in markdown mode, then back: it is still in view */
  await wheelTo(Math.round((await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)) / 2));
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "markdown mode", ms: 5000 }, S.markdown);
  await settled(page);
  await page.mouse.click(400, (await page.evaluate(() => innerHeight)) - 30);
  await page.keyboard.press("Control+Meta+m");
  await waitShown(page, { name: "HTML mode", ms: 5000 }, S.editor);
  await page.waitForTimeout(400);
}
async function caretSeenMarkdownM(): Promise<void> {
  await log("a caret seen in markdown mode, ⌃⌘M back", { caretInView: await page.evaluate(() => { const s = getSelection(); if (!s.rangeCount) return null; const r = s.getRangeAt(0).getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }) });
}
section("sections fold on a journal day and a commonplace", async () => {
  /* a day and a commonplace under `##` headings: every section open on arrival, the triangle closing one to its word count, the closing kept when the day is left and opened again */
  await write("2026-09-03", "the morning\n\n## Walk\n\none two three four\n\n## Reading\n\nfive six seven\n");
  await R.settle(page);
  await log("a journal day with sections opened", await R.folds(page));
  await R.clickFoldTriangle(page, "Walk");
  await rest(page);
  await log("its Walk section closed", await R.folds(page));
  await go("commonplace/Horace");
  await go("2026-09-03");
  await R.settle(page);
  await log("the day opened again", await R.folds(page));
  await write("commonplace/Sectioned", "# Sectioned\n\n## One\n\nalpha beta\n\n## Two\n\ngamma\n");
  await R.settle(page);
  await log("a commonplace with sections opened", await R.folds(page));
});
section("contents folds", async () => {
  /* a work's contents folding under its headings: the stanza seeds' Faerie Queene, its contents page a `##` Book heading over a canto link — closed on arrival with its count, opened by the triangle in the margin, remembered with the link followed from it on the way back */
  await seed(STANZA_SEEDS);
  await go("bookshelf/Spenser%2C%20Edmund/The%20Faerie%20Queene");
  await R.settle(page);
  await log("a contents page opened", await R.folds(page));
  await R.clickFoldTriangle(page, "Book I");
  await log("the triangle clicked", await R.folds(page));
  await page.click(S.editorLink("#bookshelf/Spenser%2C%20Edmund/The%20Faerie%20Queene/1.1")).catch(() => {});
  await A.waitEntry(page, "bookshelf/Spenser, Edmund/The Faerie Queene/1.1", 5000);
  await log("its canto followed", { entry: await A.entry(page) });
  await wheelTo(0);
  await go("bookshelf/Spenser%2C%20Edmund/The%20Faerie%20Queene");
  await rest(page);
  await log("back on the contents", await R.folds(page));
});
