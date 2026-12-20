import { section, page, A, R, S, log, go, seededIn, rest, settled, fixture, writeAll, AUGUSTINE_SEEDS, saidText } from "./kit.ts";
import { waitState } from "../adapters/waits.ts";

section("a work in stanzas", async () => {
  /* any work in stanza fences refers by stanza, with no directive: Hávamál, a root that names no author, its stanzas paired with a translation */
  await A.foreignWrite(page, "bookshelf/Havamal", "# Hávamál\n\n::: reference\nby title alone\n:::\n\n::: stanza 76\nDeyr fé | Cattle die,\ndeyja frændr | kinsmen die,\ndeyr sjálfr it sama | the self dies likewise;\nen orðstírr | but the renown\ndeyr aldregi | for the one who gets good fame\nhveim er sér góðan getr | dies never.\n:::\n\n::: stanza 77\nDeyr fé | Cattle die,\ndeyja frændr | kinsmen die,\ndeyr sjálfr it sama | the self dies likewise;\nek veit einn | I know one thing\nat aldri deyr | that never dies:\ndómr um dauðan hvern | the repute of each of the dead.\n:::");
  const seeded = await seededIn("bookshelf/Havamal");
  await page.goto(A.url("bookshelf/Havamal"));
  await A.waitEntry(page, "bookshelf/Havamal", 5000);
  await R.settle(page);
  await R.selectBetween(page, "Deyr fé", "it sama");
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R on three lines of a stanza", { seeded, lines: await R.clipboardLines(page) });
  await R.selectBetween(page, "orðstírr", "ek veit einn");
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R across two stanzas", { lines: await R.clipboardLines(page) });
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await page.keyboard.type("77");
  await page.keyboard.press("Tab");
  await page.keyboard.type("4");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G stanza 77, line 4", { ...(await R.gotoToolbar(page)), landedText: await R.landedText(page) });
  await page.keyboard.press("Escape");
});
section("Old English verse", async () => {
  /* a work whose page says Old English verse refers to its half-lines: Beowulf 49-52, a root that names no author */
  await A.foreignWrite(page, "bookshelf/Beowulf", "# Beowulf\n\n::: reference\nby title alone\nby half-line\n:::\n\n::: verse 49\ngeafon on garsecg;  him wæs geomor sefa,\nmurnende mod.  Men ne cunnon\nsecgan to soðe,  selerædende,\nhæleð under heofenum,  hwa þæm hlæste onfeng.\n:::");
  const seeded = await seededIn("bookshelf/Beowulf");
  await page.goto(A.url("bookshelf/Beowulf"));
  await A.waitEntry(page, "bookshelf/Beowulf", 5000);
  await R.settle(page);
  await R.selectBetween(page, "Men ne cunnon", "onfeng");
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R from a second half-line", { seeded, lines: await R.clipboardLines(page) });
  await R.selectBetween(page, "murnende", "mod");
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R on a first half-line", { lines: await R.clipboardLines(page) });
  /* beside its translation the original is quoted from the half referred to, the translation whole */
  await A.foreignWrite(page, "bookshelf/Seafarer", "# The Seafarer\n\n::: reference\nby title alone\nby half-line\n:::\n\n::: verse 80\ndream mid dugeþum.  Dagas sind gewitene, | joy with the Hosts. The days are gone\nealle onmedlan  eorþan rices; | of all the glory of the kingdoms of the earth;\nnearon nu cyningas  ne caseras | there are not now kings, nor Cæsars,\n:::");
  const paired = await seededIn("bookshelf/Seafarer");
  await page.goto(A.url("bookshelf/Seafarer"));
  await A.waitEntry(page, "bookshelf/Seafarer", 5000);
  await R.settle(page);
  await R.selectBetween(page, "Dagas sind", "ealle onmedlan");
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R from a second half-line beside its translation", { seeded: paired, lines: await R.clipboardLines(page) });
  await page.keyboard.press("Escape");
});
section("split lines", async () => {
  /* a verse line split between speakers is one line: Samson 1563, "Relate by whom." / "By Samson." / "That still lessens", each rest a space past the end of the half above and numbered with it, the 1671 margin's 1570 and 1580 where they stand; typed into the first half, the rests follow it; ⌃⌘R on "By Samson." refers to 1563; a rest typed longer than its row has room for is set in less, not wrapped */
  await A.foreignWrite(page, "bookshelf/Milton, John/Samson Agonistes", fixture("samson-split-lines.md"));
  const seeded = await seededIn("bookshelf/Milton, John/Samson Agonistes");
  await page.goto(A.url("bookshelf/Milton%2C%20John/Samson%20Agonistes"));
  await A.waitEntry(page, "bookshelf/Milton, John/Samson Agonistes", 5000);
  await R.settle(page);
  await rest(page);
  await log("split lines in Samson", { seeded, ...(await R.splitRests(page)) });
  await R.caretAfter(page, "Relate by whom", "Relate by whom".length);
  await page.keyboard.type(" then");
  await rest(page);
  await rest(page);
  await log("typed into the first half of a split line", await R.splitRests(page));
  await R.selectBetween(page, "By Samson", "By Samson");
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R on the rest of a split line", { lines: await R.clipboardLines(page) });
  await page.keyboard.press("Escape");
  await R.caretAfter(page, "That still lessens", "That still lessens".length);
  await page.keyboard.type(" and converts the sorrow nigh to joy, and more");
  await rest(page);
  await rest(page);
  await log("a rest typed past its row's width", await R.splitRests(page));
});
section("dual-language", async () => {
  /* Ovid's Latin beside Miller's prose: each sentence level with the row its Latin starts on, the Latin waiting where the English runs long, split lines set in (one opening a fence, past the half the fence before closes), a note under the column its mark is in, the English held to 30em; typed longer, a sentence still clears the next */
  await dualLanguageOvid();
  await dualLanguageBlockNote();
});
async function dualLanguageOvid(): Promise<void> {
  await dualLanguageInOvid();
  await gotoToolbarSkippedLine();
}
async function dualLanguageInOvid(): Promise<void> {
  await A.foreignWrite(page, "bookshelf/Ovid/Metamorphoses/Book 1", fixture("ovid-metamorphoses-1.md"));
  const seeded = await seededIn("bookshelf/Ovid/Metamorphoses/Book 1");
  await page.goto(A.url("bookshelf/Ovid/Metamorphoses/Book%201"));
  await A.waitEntry(page, "bookshelf/Ovid/Metamorphoses/Book 1", 5000);
  await R.settle(page);
  await rest(page);
  await log("dual-language in Ovid", { seeded, ...(await R.dualLayout(page)) });
  await R.caretAfter(page, "Men call it Tempe", "Men call it Tempe".length);
  await page.keyboard.type(", a name the valley keeps to this day among the shepherds of Thessaly who drive their flocks along its river");
  await rest(page);
  await rest(page);
  await log("a sentence typed longer than its Latin", await R.dualLayout(page));
  await R.caretAfter(page, "remoter regions by its roar", "remoter regions by its roar".length);
  await page.keyboard.press("ArrowDown");
  await rest(page);
  await log("ArrowDown from a sentence's last line", { cell: await R.caretCell(page) });
  await page.keyboard.press("ArrowUp");
  await rest(page);
  await log("ArrowUp from a sentence's first line", { cell: await R.caretCell(page) });
  /* down the English column out of a block: to a note under the English, past a note under the Latin to the next block's first sentence, and up again */
  await R.caretAfter(page, "to a world o’erwhelmed.”", "to a world o’erwhelmed.”".length);
  await page.keyboard.press("ArrowDown");
  await rest(page);
  await log("ArrowDown from a sentence above a note under the English", { cell: await R.caretCell(page) });
  await R.caretAfter(page, "Her gleaming beauty alone remained.", "Her gleaming beauty alone remained.".length);
  await settled(page);
  await page.keyboard.press("ArrowDown");
  await rest(page);
  await log("ArrowDown from a block's last sentence", { cell: await R.caretCell(page) });
  await page.keyboard.press("ArrowUp");
  await rest(page);
  await log("ArrowUp from a block's first sentence", { cell: await R.caretCell(page) });
  /* a line the Loeb leaves out but counts: nothing drawn, the line after it 547 (qua nimium placui), and ⌃⌘G for 546 lands there saying so */
  await log("a skipped line number", await page.evaluate(() => { const row = [...document.querySelectorAll("#editor .vrow")].find((r) => r.textContent.startsWith("qua nimium placui")); return { line: row?.dataset.line ?? null, before: row?.previousElementSibling?.className, drawn: row?.previousElementSibling ? getComputedStyle(row.previousElementSibling).display : null }; }));
  await A.stored(page);   /* a save landing after the Enter takes the corner from the word this reads */
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await page.keyboard.type("546");
  await page.keyboard.press("Enter");
}
async function gotoToolbarSkippedLine(): Promise<void> {
  await rest(page);
  await log("⌃⌘G for a skipped line", { ...(await R.gotoToolbar(page)), landed: (await R.landedText(page))?.slice(0, 30) ?? null });
  await page.keyboard.press("Escape");
  await rest(page);
  /* a drag over one sentence's English: it selects that sentence alone, the Latin it stands beside marked as selected, and ⌃⌘R refers to and quotes that Latin */
  await R.dragCell(page, "Through this the River Peneus");
  await rest(page);
  await log("a drag over one sentence's English", await R.dualSelection(page));
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  await log("⌃⌘R on one sentence's English", { lines: await R.clipboardLines(page) });
  await page.keyboard.press("Escape");
  await rest(page);
  /* quoted, the block stays dual-language: two Latin lines beside a six-line sentence keep together, the English held inside the quotation */
  await R.selectBetween(page, "ut canis in vacuo", "ille salutem;");
  await R.waitToolbar(page);
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  const quoted = await R.clipboardLines(page);
  await page.keyboard.press("Escape");
  await go("commonplace/Quoted%20Ovid");
  await page.click(S.editor);
  await page.keyboard.press("Meta+v");
  const fitted = await waitState(page, { name: "fitted measure", ms: 3000 }, () => document.querySelector("#editor .ProseMirror.fitted"));
  /* the fit's settle, the app's own clock */
  await page.waitForTimeout(600);
  await rest(page);
  await log("⌃⌘R across a long sentence, pasted", { lines: quoted, fitted, ...(await R.dualQuote(page)) });
}
async function dualLanguageBlockNote(): Promise<void> {
  /* a dual-language block in a note: Satire 1.10's bracketed lines, their English at the page's English edge, each note under its own column, the Latin unwrapped */
  await A.foreignWrite(page, "bookshelf/Horace/Satires/1.10", fixture("horace-satires-1.10.md"));
  await page.goto(A.url("bookshelf/Horace/Satires/1.10"));
  await A.waitEntry(page, "bookshelf/Horace/Satires/1.10", 5000);
  await R.settle(page);
  await rest(page);
  await log("a dual-language block in a note", await R.dualInset(page));
}
section("facing numbers", async () => {
  /* Ovid's Latin beside Golding's verse: a verse block numbered on both sides, Golding's numbers drawn on the right; a row with nothing on the left takes no Latin number; ⌃⌘G goes by Golding's numbers; ⌃⌘R refers to both */
  await facingNumbersOpening();
  await verseBlockNumberedBoth();
  await gotoToolbarGoldingLine();
  await goldingLineFollowing();
});
async function facingNumbersOpening(): Promise<void> {
  await A.foreignWrite(page, "bookshelf/Ovid/Metamorphoses (with Golding’s translation)", "# *Metamorphoses* (with Golding’s translation)\n\n- [Book 7](#bookshelf/Ovid/Metamorphoses%20(with%20Golding%E2%80%99s%20translation)/Book%207)\n");
  await A.foreignWrite(page, "bookshelf/Ovid/Metamorphoses (with Golding’s translation)/Book 7", fixture("ovid-golding-7.md"));
  await page.goto(A.url("bookshelf/Ovid/Metamorphoses%20(with%20Golding%E2%80%99s%20translation)/Book%207"));
  await A.waitEntry(page, "bookshelf/Ovid/Metamorphoses (with Golding’s translation)/Book 7", 5000);
  await R.settle(page);
  await rest(page);
}
async function verseBlockNumberedBoth(): Promise<void> {
  await log("a verse block numbered on both sides", await page.evaluate(() => {
    const block = document.querySelector("#editor .verse[data-facing]");
    if (!block) return { block: false };
    const rows = [...block.querySelectorAll(":scope > .vrow")];
    const lines = (el: Element) => { const g = document.createRange(); g.selectNodeContents(el); return new Set([...g.getClientRects()].filter((x) => x.width).map((x) => Math.round(x.top))).size; };
    const golding = rows.map((r) => r.querySelector(".vcell + .vcell")).filter(Boolean);
    const widest = Math.max(...golding.map((c) => { const g = document.createRange(); g.selectNodeContents(c); return g.getBoundingClientRect().right; }));
    const first = rows.find((r) => r.classList.contains("rshown"));
    const after = first ? getComputedStyle(first, "::after") : null;
    return {
      fitted: !!document.querySelector("#editor .ProseMirror.fitted"),
      rows: rows.length,
      left: rows.filter((r) => r.classList.contains("shown")).map((r) => r.dataset.line).join(" "),
      right: rows.filter((r) => r.classList.contains("rshown")).map((r) => r.dataset.facing).join(" "),
      unnumbered: rows.filter((r) => r.dataset.facing && !r.dataset.line).map((r) => r.dataset.facing).join(" "),
      drawn: after ? after.content : null,
      clear: after ? Math.round(first.getBoundingClientRect().left + parseFloat(after.left) - widest) : null,
      wrapped: rows.filter((r) => [...r.querySelectorAll(".vcell")].concat(r.classList.contains("vpair") ? [] : [r]).some((c) => lines(c) > 1)).length,
    };
  }));
}
async function gotoToolbarGoldingLine(): Promise<void> {
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await page.keyboard.type("265");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G for a Golding line", { ...(await R.gotoToolbar(page)), landed: (await R.landedText(page))?.slice(0, 40) ?? null });
  await page.keyboard.press("Escape");
  await rest(page);
  await R.selectBetween(page, "Ye Ayres and windes", "darkes the Sun at Noone.");
  await R.waitToolbar(page);
  const shown = await refAll();
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
  const lines = await R.clipboardLines(page);
  await log("⌃⌘R across Prospero's borrowing", { label: lines[0], fence: lines.find((l) => l.includes(":::")), first: lines.find((l) => l.startsWith("> ") && !l.includes(":::")) ?? null, rows: lines.length, refAll: shown });
  await page.evaluate(() => document.querySelector(".fmt button[title='Copy a reference to both columns']")?.click());
  await rest(page);
  const all = await R.clipboardLines(page);
  await page.keyboard.press("Escape");
  await rest(page);
  await R.selectBetween(page, "Jason", "Medea");
  await R.waitToolbar(page);
  await rest(page);
  await log("Ref (all) across Prospero's borrowing", { label: all[0], fence: all.find((l) => l.includes(":::")), rows: all.length, refAllOverHeading: await refAll() });
}
const refAll = () => page.evaluate(() => { const b = document.querySelector(".fmt button[title='Copy a reference to both columns']"); return b ? !b.hidden && getComputedStyle(b).display !== "none" : null; });
async function goldingLineFollowing(): Promise<void> {
  await page.keyboard.press("Escape");
}
section("scripture's Verse box", async () => {
  /* a Bible's chapters are asked by verse, whichever block they are set in */
  for (const [root, fence] of [["KJV", "::: verse numbered\nIn the beginning.\nAnd the earth.\nAnd God said.\n:::"], ["Douay-Rheims", "::: prose numbered\nIn principio. | In the beginning.\nTerra autem. | And the earth.\nDixitque Deus. | And God said.\n:::"]]) {
    const chapter = "bookshelf/" + root + "/Genesis/1";
    await A.foreignWrite(page, "bookshelf/" + root, "# " + root + "\n\n::: reference\nby chapter and verse\n:::\n");
    await A.foreignWrite(page, "bookshelf/" + root + "/Genesis", "# Genesis\n");
    await A.foreignWrite(page, chapter, "# Genesis 1\n\n" + fence + "\n");
    await page.goto(A.url(chapter));
    /* reloaded, and the warm waited for: a hash change alone left the work's
       entry to arrive as another tab's write, and a ⌃⌘G before it landed said
       Line where the convention says Verse */
    await page.reload();
    await A.waitEntry(page, chapter, 5000);
    await waitState(page, { name: "warm", ms: 5000 }, () => window.__published("probe").includes("all;"));
    await R.settle(page);
    await rest(page);
    await page.keyboard.press("Control+Meta+g");
    await rest(page);
    await page.keyboard.type("2");
    await page.keyboard.press("Enter");
    await rest(page);
    await log("⌃⌘G 2 in " + root, { box: await page.evaluate(() => document.querySelector("label[for=lineinput]").textContent), landedOn: await page.evaluate(() => document.querySelector("#editor .landed")?.textContent.slice(0, 24) ?? null) });
    await page.keyboard.press("Meta+a");
    await page.keyboard.type("99");
    await page.keyboard.press("Enter");
    await rest(page);
    await log("⌃⌘G 99 in " + root, { said: await saidText() });
    await page.keyboard.press("Escape");
    await rest(page);
  }
});
section("by book, chapter, and paragraph", async () => {
  /* the Line box takes a paragraph on such a work, and ⌃⌘R names the book, the chapter and the paragraph */
  await byParagraphOpening();
  await byParagraphFollowing();
});
async function byParagraphOpening(): Promise<void> {
  await byParagraphWork();
  await backWorkParagraph();
}
const AUGUSTINE = "bookshelf/Augustine/De Doctrina Christiana", AUGUSTINE_BOOK = AUGUSTINE + "/Book 2";
async function byParagraphWork(): Promise<void> {
  await gotoToolbarOnWorkByParagraph();
  await escapeOnWorkByParagraph();
  await referenceOnWorkByParagraph();
  await gotoToolbarNextPageAfterWork();
}
async function gotoToolbarOnWorkByParagraph(): Promise<void> {
  await writeAll(AUGUSTINE_SEEDS);
  await page.goto(A.url(AUGUSTINE_BOOK.replace(/ /g, "%20")));
  await A.waitEntry(page, AUGUSTINE_BOOK, 5000);
  await R.settle(page);
  await rest(page);
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await page.keyboard.type("61");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G 61 on a work by paragraph", { ...(await R.gotoToolbar(page)), landedOn: await landed(), box: await boxLabel() });
  await page.keyboard.press("Meta+a");
  await page.keyboard.type("61x");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G 61x on a work by paragraph", { said: await saidText() });
  await page.keyboard.press("Meta+a");
  await page.keyboard.type("99");
  await page.keyboard.press("Enter");
  await rest(page);
  await log("⌃⌘G 99 on a work by paragraph", { landedOn: await landed(), said: await saidText() });
  await page.keyboard.press("Escape");
  await rest(page);
}
async function escapeOnWorkByParagraph(): Promise<void> {
  await R.selectBetween(page, "Nam quid aliud", "Nam quid aliud");
  await page.keyboard.press("Control+Meta+r");
  await rest(page);
}
async function referenceOnWorkByParagraph(): Promise<void> {
  const label = await page.evaluate(async () => { for (let i = 0; i < 40; i++) { const t = await navigator.clipboard.readText().catch(() => ""); if (t.includes("Augustine")) return t.split("\n")[0].replace(/\]\(#[^)]*\)/, "]"); await new Promise((r) => setTimeout(r, 50)); } return "not landed"; });
  /* a miss carries the selection's last calls and the editor's last writes */
  const missed = label === "not landed" ? await page.evaluate(() => ({ missed: "the reference did not land", selected: getSelection().toString().length, calls: window.__selCalls ?? [], writes: window.__muts ?? [] })) : {};
  await log("⌃⌘R on a work by paragraph", { label, ...missed });
  await page.evaluate(() => { location.hash = "#commonplace/Horace"; });
  await R.settle(page);
  await rest(page);
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
}
async function gotoToolbarNextPageAfterWork(): Promise<void> {
  await log("⌃⌘G on the next page after a work by paragraph", { open: await page.evaluate(() => !document.querySelector(".goto-toolbar").hidden), box: await boxLabel() });
  await page.evaluate((h) => { location.hash = h; }, "#" + AUGUSTINE_BOOK.replace(/ /g, "%20"));
  await A.waitEntry(page, AUGUSTINE_BOOK, 5000);
}
async function backWorkParagraph(): Promise<void> {
  await R.settle(page);
  await rest(page);
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await log("back on a work by paragraph", { open: await page.evaluate(() => !document.querySelector(".goto-toolbar").hidden), box: await boxLabel() });
}
const landed = () => page.evaluate(() => document.querySelector("#editor .landed")?.textContent.slice(0, 24) ?? null);
const boxLabel = () => page.evaluate(() => document.querySelector("label[for=lineinput]").textContent);
async function byParagraphFollowing(): Promise<void> {
  await page.keyboard.press("Escape");
  await rest(page);
}

section("column marks", async () => {
  /* a selection begun on a line's closing punctuation, as a hand's drag leaves it: on every row kind, what the marks show beyond the selection, whether Ref (all) is offered, and what ⌃⌘R quotes. Set, not dragged: a drag is aimed by where the text stands on screen, which anything shown above it moves */
  await writeAll({ "commonplace/Golding": fixture("ovid-golding-7.md"), "commonplace/Samson": fixture("samson-split-lines.md") });
  await marksAfterSelecting("commonplace/Horace", "a paired line's closing comma into the next line's Latin", ["ancestors,", 9], ["o et praes", 9]);
  await marksAfterSelecting("commonplace/Horace", "a paired line's English into the next line's Latin", ["born of monarch", 5], ["o et praes", 9]);
  await marksAfterSelecting("commonplace/Golding", "a block numbered on both sides, from a line's closing comma", ["with fulsome face,", 17], ["Medea with", 10]);
  await marksAfterSelecting("commonplace/Samson", "plain verse, from a line's closing stop", ["we long to know.", 15], ["It would burst", 14]);
  await marksAfterSelecting("commonplace/Samson", "a split line's rest, from the closing stop of the line it splits", ["Relate by whom.", 14], ["By Samson.", 6]);
});
async function marksAfterSelecting(key: string, label: string, [from, at]: [string, number], [to, end]: [string, number]): Promise<void> {
  await go(key);
  await R.selectFrom(page, [from, at], [to, end]);
  await rest(page);
  const shown = await page.evaluate(() => ({
    selected: getSelection().toString().replace(/\s+/g, " ").slice(0, 60),
    marked: [...document.querySelectorAll("#editor .dl-covered")].map((e) => e.textContent),
    refAll: !(document.querySelector(".fmt button[title='Copy a reference to both columns']") as HTMLElement | null)?.hidden,
  }));
  /* the clipboard emptied first, and read once the reference has filled it */
  await page.evaluate(() => navigator.clipboard.writeText("")).catch(() => {});
  await page.keyboard.press("Control+Meta+r");
  await page.evaluate(async () => { for (let i = 0; i < 40; i++) { if (await navigator.clipboard.readText().catch(() => "")) return; await new Promise((r) => setTimeout(r, 50)); } });
  await log(label, { ...shown, quoted: await R.clipboardLines(page) });
  await page.keyboard.press("Escape");
}

section("prose and verse paired", async () => {
  /* a prose block and a verse block paired in one entry: the verse's English starts where the prose's does, its original at least as wide as that needs */
  await writeAll({
    "bookshelf/Dante": "# Dante",
    "bookshelf/Dante/Vita Nuova": "# Vita Nuova\n\n::: reference\nprose by paragraph, verse by line\n:::",
    "bookshelf/Dante/Vita Nuova/12": "# Vita Nuova, 12\n\n::: prose\nOra, tornando al proposito, dico che poi che la mia beatitudine mi fue negata, mi giunse tanto dolore, che, partito me da le genti, in solinga parte andai a bagnare la terra d’amarissime lagrime. | And now, resuming my discourse, I will go on to relate that when, for the first time, this beatitude was denied me, I fell into such grief that, parting myself from others, I went into a lonely place to bathe the ground with most bitter tears.\n:::\n\n::: verse\nBallata, i’ voi che tu ritrovi Amore, | Song, ’tis my will that thou do seek out Love,\ne con lui vade a madonna davante, | And go with him where my dear lady is;\n:::",
  });
  await go("bookshelf/Dante/Vita%20Nuova/12");
  await settled(page);
  const englishes = () => page.evaluate(() => {
    const english = (sel: string) => document.querySelector(`#editor ${sel} > .vpair > .vcell + .vcell`)!.getBoundingClientRect().left;
    /* within a pixel: the shrunken prose's columns stand at fractions of one */
    return { prose: Math.round(english(".prose")), oneColumn: Math.abs(english(".prose") - english(".verse")) < 1 };
  });
  await log("the two Englishes", await englishes());
  /* a window narrower than paired prose's measure: its columns shrink, and the verse's English with them */
  await page.setViewportSize({ width: 900, height: 600 });
  await settled(page);
  await log("the two Englishes in a narrower window", await englishes());
  await page.setViewportSize({ width: 1000, height: 600 });
  await settled(page);
  /* ⌃⌘G on a chapter of prose and verse: Verse Line, or Prose Paragraph, each box landing in its own form */
  const shown = () => page.evaluate(() => [...document.querySelectorAll(".goto-toolbar .ask:not([hidden]) label, .goto-toolbar .askor:not([hidden])")].map((l) => (l.textContent ?? "").trim()));
  const landedOn = () => page.evaluate(() => (document.querySelector("#editor .landed")?.textContent ?? "").slice(0, 28));
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await log("⌃⌘G on prose and verse", { boxes: await shown() });
  await page.fill("#pageinput", "1");
  await page.press("#pageinput", "Enter");
  await rest(page);
  await log("Prose Paragraph 1, Enter", { landed: await landedOn() });
  await page.fill("#lineinput", "2");
  await page.press("#lineinput", "Enter");
  await rest(page);
  await log("Verse Line 2, Enter", { landed: await landedOn(), boxes: { line: await page.inputValue("#lineinput"), paragraph: await page.inputValue("#pageinput") } });
  /* ⌃⌘R on the poem and on the prose: a poem named by its first line, the prose by its paragraph alone */
  await page.keyboard.press("Escape");
  await rest(page);
  await R.selectBetween(page, "e con lui", "davante,");
  await R.waitToolbar(page);
  await R.cornerAfter(page, () => page.keyboard.press("Control+Meta+r"), /copied|copy/);
  const poemLabel = (await R.clipboardLines(page))[0];
  await log("⌃⌘R on the poem's second line", { label: poemLabel });
  await R.selectBetween(page, "Ora, tornando", "proposito");
  await page.keyboard.press("Control+Meta+r");
  /* the corner already says copied: what is waited for is a change on the clipboard */
  let proseLabel = poemLabel;
  for (let i = 0; i < 20 && proseLabel === poemLabel; i++) { await rest(page); proseLabel = (await R.clipboardLines(page))[0]; }
  await log("⌃⌘R on the prose", { label: proseLabel });
});

const EUTHYPHRO = {
    "bookshelf/Plato": "# Plato\n\n- [Euthyphro](#bookshelf/Plato/Euthyphro)",
    "bookshelf/Plato/Euthyphro": "# Euthyphro\n\n::: prose\n⟨2a⟩ ΕΥΘ. τί νεώτερον, ὦ Σώκρατες, γέγονεν, ὅτι σὺ τὰς ἐν Λυκείῳ καταλιπὼν διατριβὰς ἐνθάδε νῦν διατρίβεις περὶ τὴν τοῦ βασιλέως στοάν; οὐ γάρ που καὶ σοί γε δίκη τις οὖσα τυγχάνει πρὸς τὸν βασιλέα ὥσπερ ἐμοί. | *Euthyphro.* Why have you left the Lyceum, Socrates? and what are you doing in the Porch of the King Archon? Surely you cannot be concerned in a suit before the King, like myself?\nΣΩ. οὔτοι δὴ Ἀθηναῖοί γε, ὦ Εὐθύφρων, δίκην αὐτὴν καλοῦσιν ἀλλὰ γραφήν. | *Socrates.* Not in a suit, Euthyphro; impeachment is the word which the Athenians use.\n⟨2b⟩ ΕΥΘ. τί φῄς; γραφὴν σέ τις, ὡς ἔοικε, γέγραπται· οὐ γὰρ ἐκεῖνό γε καταγνώσομαι, ὡς σὺ ἕτερον. | *Euth.* What! I suppose that some one has been prosecuting you, for I cannot believe that you are the prosecutor of another.\nΣΩ. καὶ πόλεμον ἆρα ἡγῇ σὺ εἶναι τῷ ὄντι ἐν τοῖς θεοῖς πρὸς ἀλλήλους, καὶ ἔχθρας γε δεινὰς καὶ μάχας καὶ ἄλλα τοιαῦτα πολλά, οἷα λέγεταί τε ὑπὸ τῶν ποιητῶν, καὶ ὑπὸ τῶν ⟨6c⟩ ἀγαθῶν γραφέων τά τε ἄλλα ἱερὰ ἡμῖν καταπεποίκιλται, καὶ δὴ καὶ τοῖς μεγάλοις Παναθηναίοις ὁ πέπλος μεστὸς τῶν τοιούτων ποικιλμάτων ἀνάγεται εἰς τὴν ἀκρόπολιν; ταῦτα ἀληθῆ φῶμεν εἶναι, ὦ Εὐθύφρων; | *Soc.* And do you really believe that the gods fought with one another, and had dire quarrels, battles, and the like, as the poets say, and as you may see represented in the works of great artists? The temples are full of them; and notably the robe of Athene, which is carried up to the Acropolis at the great Panathenaea, is embroidered with them. Are all these tales of the gods true, Euthyphro?\nΕΥΘ. μὴ μόνον γε, ὦ Σώκρατες, ἀλλʼ ὅπερ ἄρτι εἶπον, καὶ ἄλλα σοι ἐγὼ πολλά, ἐάνπερ βούλῃ, περὶ τῶν θείων διηγήσομαι, ἃ σὺ ἀκούων εὖ οἶδʼ ὅτι ἐκπλαγήσῃ. | *Euth.* Yes, Socrates; and, as I was saying, I can tell you, if you would like to hear them, many other things about the gods which would quite amaze you.\nΣΩ. οὐκ ἂν θαυμάζοιμι. ἀλλὰ ταῦτα μέν μοι εἰς αὖθις ἐπὶ σχολῆς διηγήσῃ· νυνὶ δὲ ὅπερ ἄρτι σε ἠρόμην πειρῶ ⟨6d⟩ σαφέστερον εἰπεῖν. οὐ γάρ με, ὦ ἑταῖρε, τὸ πρότερον ἱκανῶς ἐδίδαξας ἐρωτήσαντα τὸ ὅσιον ὅτι ποτʼ εἴη, ἀλλά μοι εἶπες ὅτι τοῦτο τυγχάνει ὅσιον ὂν ὃ σὺ νῦν ποιεῖς, φόνου ἐπεξιὼν τῷ πατρί. | *Soc.* I dare say; and you shall tell me them at some other time when I have leisure. But just at present I would rather hear from you a more precise answer, which you have not as yet given, my friend, to the question, What is ‘piety’? When asked, you only replied, Doing as you do, charging your father with murder.\n:::\n\n::: note\nA note naming ⟨7a⟩, where no page begins.\n:::",
};
const BOOK_6 = {
    "bookshelf/Cicero": "# Cicero\n\n- [Republic (De re publica)](#bookshelf/Cicero/Republic%20%28De%20re%20publica%29)",
    "bookshelf/Cicero/Republic (De re publica)": "# Republic (*De re publica*)\n\n- [Book 6](#bookshelf/Cicero/Republic%20%28De%20re%20publica%29/Book%206)",
    "bookshelf/Cicero/Republic (De re publica)/Book 6": "# Book 6\n\n::: prose\n⟨§9⟩ IX. *S.* Cum in Africam venissem M’. Manilio consuli ad quartam legionem tribunus, ut scitis, militum, nihil mihi fuit potius, quam ut Masinissam convenirem regem, familiae nostrae iustis de causis amicissimum. ad quem ut veni, conplexus me senex conlacrimavit aliquantoque post suspexit ad caelum et: Grates, inquit, tibi ago, summe Sol, vobisque, reliqui caelites, quod, ante quam ex hac vita migro, conspicio in meo regno et his tectis P. Cornelium Scipionem, cuius ego nomine ipso recreor; itaque numquam ex animo meo discedit illius optimi atque invictissimi viri memoria. deinde ego illum de suo regno, ille me de nostra re publica percontatus est, multisque verbis ultro citroque habitis ille nobis consumptus est dies. | ⟨§9⟩ IX. *Scipio.* I was military tribune in the Fourth Legion in Africa under the consul Manius Manilius, as you know. When I arrived in that country my greatest desire was to meet King Masinissa, who for excellent reasons was a very close friend of my family. When I came into his presence the aged man embraced me and wept copiously; after a short interval, turning his eyes up to heaven, he uttered these words: “I thank thee, O supreme Sun, and ye other heavenly beings, that, before I depart this life, I see within my kingdom and under my roof Publius Cornelius Scipio, by the mere sound of whose name I am refreshed; so little has the memory of that noble and invincible hero faded from my memory!” Then I questioned him about his kingdom, while he inquired of me about our commonwealth, and we spent the whole day in an extended discussion of both.\n⟨§14⟩ XIV. Hic ego, etsi eram perterritus non tam mortis metu quam insidiarum a meis, quaesivi tamen, viveretne ipse et Paulus pater et alii, quos nos extinctos arbitraremur. | ⟨§14⟩ XIV. Though I was then thoroughly terrified, more by the thought of treachery among my own kinsmen than by the fear of death, nevertheless I asked him whether he and my father Paulus and the others whom we think of as dead, were really still alive.\nImmo vero, inquit, hi vivunt, qui e corporum vinculis tamquam e carcere evolaverunt, vestra vero, quae dicitur, vita mors est. quin tu aspicis ad te venientem Paulum patrem? | “Surely all those are alive,” he said, “who have escaped from the bondage of the body as from a prison; but that life of yours, which men so call, is really death. Do you not see your father Paulus approaching you?”\nQuem ut vidi, equidem vim lacrimarum profudi, ille autem me complexus atque osculans flere prohibebat. | When I saw him I poured forth a flood of tears, but he embraced and kissed me, and forbade me to weep.\n⟨§15⟩ XV. atque ego ut primum fletu represso loqui posse coepi, Quaeso, inquam, pater sanctissime atque optime, quoniam haec est vita, ut Africanum audio dicere, quid moror in terris? quin huc ad vos venire propero? | ⟨§15⟩ XV. As soon as I had restrained my grief and was able to speak, I cried out: “O best and most blameless of fathers, since that is life, as I learn from Africanus, why should I remain longer on earth? Why not hasten thither to you?”\n:::\n\n::: note\nA note naming ⟨§30⟩, where no section begins.\n:::",
};
/* the gutter as drawn: no attribute says whether a note's numbers show */
const drawnGutter = () => page.evaluate(() => [...document.querySelectorAll("#editor .page-label")].map((l) => getComputedStyle(l, "::after").content));
async function openedFresh(entries: Record<string, string>, key: string): Promise<void> {
  await writeAll(entries);
  await go(key);
  await settled(page);
}
section("passages gutter", async () => {
  await openedFresh(EUTHYPHRO, "bookshelf/Plato/Euthyphro");
  await log("the gutter", await drawnGutter());
});
section("sections gutter", async () => {
  await openedFresh(BOOK_6, "bookshelf/Cicero/Republic (De re publica)/Book 6");
  await log("the gutter", await drawnGutter());
});
section("numbers in a note", async () => {
  /* a layout reading: a numbered verse in a note, at one, two and three digits, its number ending before its words */
  await openedFresh(NUMBERED_NOTES, "commonplace/Numbered notes");
  await log("each number against its line", await page.evaluate(() => [...document.querySelectorAll("#editor div.note .ln.shown")].map((ln) => {
    const block = ln.parentElement!.getBoundingClientRect(), right = block.right - parseFloat(getComputedStyle(ln, "::before").right);
    const first = document.createRange(), text = [...ln.childNodes].find((c) => c.nodeType === Node.TEXT_NODE)!;
    first.setStart(text, 0); first.setEnd(text, 1);
    return { line: (ln as HTMLElement).dataset.line, clear: first.getBoundingClientRect().left - right >= 4 };
  })));
});
const NUMBERED_NOTES = {
  "commonplace/Numbered notes": "# Numbered notes\n\nA paragraph with its notes.\n\n::: note\n[KJV, Ecclesiastes 10.3](#bookshelf/KJV/Ecclesiastes/10):\n\n> ::: verse 3 numbered\n> Yea also, when he that is a fool walketh by the way, his wisdom faileth *him*, and he saith to every one *that* he *is* a fool.\n> :::\n:::\n\n::: note\n[KJV, Matthew 5.25](#bookshelf/KJV/Matthew/5):\n\n> ::: verse 25 numbered\n> Agree with thine adversary quickly, whiles thou art in the way with him; lest at any time the adversary deliver thee to the judge, and the judge deliver thee to the officer, and thou be cast into prison.\n> :::\n:::\n\n::: note\n[KJV, Psalms 119.125](#bookshelf/KJV/Psalms/119):\n\n> ::: verse 125 numbered\n> I *am* thy servant; give me understanding, that I may know thy testimonies.\n> :::\n:::\n",
};

section("passages", async () => {
  /* the Euthyphro's opening and its 6c-d, as the backup has them, and a note naming a passage: ⌃⌘G's one box and a reference by passage */
  await writeAll(EUTHYPHRO);
  await go("bookshelf/Plato/Euthyphro");
  await settled(page);
  const shown = () => page.evaluate(() => [...document.querySelectorAll(".goto-toolbar .ask:not([hidden]) label, .goto-toolbar .askor:not([hidden])")].map((l) => (l.textContent ?? "").trim()));
  const landedOn = () => page.evaluate(() => document.querySelector("#editor .landed")?.getAttribute("data-page") ?? null);
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await log("⌃⌘G on the Euthyphro", { boxes: await shown() });
  const enter = async (typed: string) => { await page.fill("#pageinput", typed); await page.press("#pageinput", "Enter"); };
  for (const typed of ["6d", "6", "2B"]) {
    await enter(typed);
    await rest(page);
    await log(`Go to passage ${typed}, Enter`, { landed: await landedOn() });
  }
  for (const typed of ["6e", "9", "6f"]) await log(`Go to passage ${typed}, Enter`, { said: await R.cornerAfter(page, () => enter(typed), /passage/) });
  await page.keyboard.press("Escape");
  await rest(page);
  /* a row's translation, the row opening in 2a; then the two rows running from 6c into 6d, not the one before them, which
     opens in 6b, a passage this text lacks */
  await R.selectBetween(page, "Not in a suit", "Athenians use.");
  await R.waitToolbar(page);
  await R.cornerAfter(page, () => page.keyboard.press("Control+Meta+r"), /copied|copy/);
  const first = (await R.clipboardLines(page))[0];
  await log("⌃⌘R on Socrates’ first reply", { label: first });
  await R.selectBetween(page, "Yes, Socrates; and, as I was saying", "murder.");
  const said = await R.cornerAfter(page, () => page.keyboard.press("Control+Meta+r"), /copied|copy/);
  await log("⌃⌘R from 6c into 6d", { said, label: (await R.clipboardLines(page))[0] });
});

section("sections", async () => {
  /* the Dream's first row and section 14 into 15 of Keyes's Republic, Book 6, as the import folder has them, each section opening a row and labelled in both columns, and a note naming a section: ⌃⌘G's one box, each named once in a refusal, and a reference by section dotted onto the book */
  await writeAll(BOOK_6);
  await go("bookshelf/Cicero/Republic (De re publica)/Book 6");
  await settled(page);
  const shown = () => page.evaluate(() => [...document.querySelectorAll(".goto-toolbar .ask:not([hidden]) label, .goto-toolbar .askor:not([hidden])")].map((l) => (l.textContent ?? "").trim()));
  const landedOn = () => page.evaluate(() => document.querySelector("#editor .landed")?.getAttribute("data-page") ?? null);
  await page.keyboard.press("Control+Meta+g");
  await rest(page);
  await log("⌃⌘G on Book 6", { boxes: await shown() });
  const enter = async (typed: string) => { await page.fill("#pageinput", typed); await page.press("#pageinput", "Enter"); };
  for (const typed of ["15", "§9", "14"]) {
    await enter(typed);
    await rest(page);
    await log(`Go to section ${typed}, Enter`, { landed: await landedOn() });
  }
  for (const typed of ["30", "xiv"]) await log(`Go to section ${typed}, Enter`, { said: await R.cornerAfter(page, () => enter(typed), /section/) });
  await page.keyboard.press("Escape");
  await rest(page);
  /* a row's translation, the row opening in 9; then the last row of 14 and the first of 15 */
  await R.selectBetween(page, "I was military tribune", "Fourth Legion");
  await R.waitToolbar(page);
  await R.cornerAfter(page, () => page.keyboard.press("Control+Meta+r"), /copied|copy/);
  const first = (await R.clipboardLines(page))[0];
  await log("⌃⌘R on the Dream's first row", { label: first });
  await R.selectBetween(page, "When I saw him", "hasten thither to you?");
  const said = await R.cornerAfter(page, () => page.keyboard.press("Control+Meta+r"), /copied|copy/);
  await log("⌃⌘R from 14 into 15", { said, label: (await R.clipboardLines(page))[0] });
});
