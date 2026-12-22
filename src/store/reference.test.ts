import { test, expect } from "vitest";
import {
  REFERENCE_DATED, REFERENCE_TOKEN, REFERENCE_DIVISION, referenceNumeral,
  referenceAbsorbs, referenceAuthor, referenceLabel, mdLabel, type Journal,
} from "./reference.ts";
import { NS_BOOK, NS_COMMONPLACE } from "./keys.ts";
import { runOf } from "../model/pageLabels.ts";
import { journalOf, firstHeading } from "./headings.ts";


test("referenceNumeral: a digit-led token or a division word is a numeral, everything else a title", () => {
  expect(referenceNumeral("19", true)).toBe("19");
  expect(referenceNumeral("2.1", true)).toBe("2.1");
  expect(referenceNumeral("3m9", true)).toBe("3m9");
  expect(referenceNumeral("Book 1", true)).toBe("1");
  expect(referenceNumeral("Letter 31", true)).toBe("31");
  expect(referenceNumeral("Scène 2", true)).toBe("2");
  expect(referenceNumeral("Fit 1. The Landing", true)).toBe("1");
  expect(referenceNumeral("Book 11 · Guido", true)).toBe("11");
  expect(referenceNumeral("Book 1", false)).toBe(null);
  expect(referenceNumeral("19", false)).toBe("19");
  expect(referenceNumeral("A Cradle Song", true)).toBe(null);
  expect(referenceNumeral("2023-11-12-the-shakespeare-code", true)).toBe(null);
  expect(referenceNumeral("25. The Oracles", true)).toBe(null);
  expect(referenceNumeral("29-2 The Shakespeare Code", true)).toBe(null);
  expect(referenceNumeral("2023-11-12", true)).toBe("2023-11-12");
  expect(REFERENCE_DATED.test("2023-11-12-x")).toBe(true);
  expect(REFERENCE_TOKEN.test("2.1")).toBe(true);
  expect(REFERENCE_DIVISION.test("Scène 2")).toBe(true);
});

test("referenceAbsorbs: a numeral spelling its parent's does not repeat it", () => {
  expect(referenceAbsorbs("3", "3m9")).toBe(true);
  expect(referenceAbsorbs("2", "2")).toBe(false);
  expect(referenceAbsorbs("1", "11m2")).toBe(false);
  expect(referenceAbsorbs("", "3m9")).toBe(false);
});

test("referenceAuthor: a book's surname off the key, Gesta for a day, nothing for a commonplace", () => {
  expect(referenceAuthor(NS_BOOK.key, "Milton, John")).toBe("Milton");
  expect(referenceAuthor(NS_BOOK.key, "Virgil")).toBe("Virgil");
  expect(referenceAuthor("2021-06-22", "Walk")).toBe("Gesta");
  expect(referenceAuthor("2026-03-10", null)).toBe("Gesta");
  expect(referenceAuthor(NS_COMMONPLACE.key, "Sean's Books")).toBe("");
});

// the corpus cases, over a journal of headings
const journal: Journal = journalOf({
  "bookshelf/Milton, John/Paradise Lost": "# Paradise Lost\n",
  "bookshelf/Milton, John/The Fifth Ode of Horace": "# The Fifth Ode of Horace",
  "bookshelf/Milton, John/Paradise Lost/Book 1": "# Book 1\n\n::: verse\nOf man's first\n:::",
  "bookshelf/Shakespeare, William/King John": "# King John",
  "bookshelf/Rostand, Edmond/Cyrano de Bergerac": "# Cyrano de Bergerac",
  "bookshelf/Boethius/Consolatio": "# De consolatione philosophiae",
  "bookshelf/Boethius/Consolatio/Book 3/3m9": "# Book 3, metre 9",
  "bookshelf/Housman, A. E/Last Poems": "# Last Poems",
  "bookshelf/Housman, A. E/Last Poems/25. The Oracles": "# 25. The Oracles",
  "bookshelf/Blake, William/Songs of Innocence/A Cradle Song": "# A Cradle Song",
  "bookshelf/Blake, William/Songs of Innocence": "# Songs of Innocence",
  "bookshelf/Dante": "# Dante\n\n::: reference\nby innermost title alone\n:::",
  "bookshelf/Dante/Commedia": "# Commedia",
  "bookshelf/Tennyson, Alfred": "# Alfred, Lord Tennyson\n\n::: reference\nby innermost title alone\n:::",
  "bookshelf/Tennyson, Alfred/Idylls of the King": "# Idylls of the King\n\n::: reference\nby this title and the part's\n:::",
  "bookshelf/Tennyson, Alfred/Idylls of the King/Gareth and Lynette": "# Gareth and Lynette",
  "bookshelf/Tennyson, Alfred/Idylls of the King/Gareth and Lynette/A Song": "# A Song",
  "bookshelf/Tennyson, Alfred/English Idyls and Other Poems": "# English Idyls and Other Poems",
  "bookshelf/Tennyson, Alfred/English Idyls and Other Poems/Ulysses": "# Ulysses",
  "bookshelf/Old English": "# Old English\n\n::: reference\nby title alone\n:::",
  "bookshelf/Old English/Beowulf": "# Beowulf",
  "bookshelf/Dante/Commedia/Inferno": "# Inferno",
  "bookshelf/Dante/Commedia (with Longfellow’s translation)": "# *Commedia* (with Longfellow’s translation)",
  "bookshelf/Dante/Commedia (with Longfellow’s translation)/Inferno": "# Inferno",
  "bookshelf/Lewis, C. S/The Screwtape Letters": "# The Screwtape Letters",
  "commonplace/Sean's Books/1": "# The Figure of Beatrice\n\ntext",
  "commonplace/Sean's Books/2": "# 2: Witchcraft\n",
  "commonplace/Notes": "no heading here",
  "bookshelf/Ovid/Metamorphoses": "# Metamorphoses",
  "bookshelf/Cicero/Republic (with Keyes’s translation)": "# *Republic* (with Keyes’s translation)",
  "bookshelf/Cicero/Republic (with Keyes’s translation)/Book 6": "# Book 6",
  "bookshelf/Ovid/Metamorphoses (with Golding’s translation)": "# *Metamorphoses* (with Golding’s translation)",
  "bookshelf/Ovid/Metamorphoses (with Golding’s translation)/Book 7": "# Book 7",
});

test("referenceLabel: a work headed as given with a translation refers to the title, and the translation's own lines after it", () => {
  const golding = "Ovid/Metamorphoses (with Golding’s translation)";
  expect(referenceLabel(NS_BOOK.key, golding + "/Book 7", { place: { kind: "numbers", text: "197-208" }, facing: "265-77" }, journal)).toBe("Ovid, *Metamorphoses*, 7.197-208 (Golding, 7.265-77)");
  expect(referenceLabel(NS_BOOK.key, golding + "/Book 7", { place: null, facing: "265-66" }, journal)).toBe("Ovid, *Metamorphoses*, 7 (Golding, 7.265-66)");
  expect(referenceLabel(NS_BOOK.key, golding + "/Book 7", { place: null }, journal)).toBe("Ovid, *Metamorphoses*, 7 (Golding)");
  expect(referenceLabel(NS_BOOK.key, golding, { place: null }, journal)).toBe("Ovid, *Metamorphoses* (Golding)");
  expect(referenceLabel(NS_BOOK.key, "Ovid/Metamorphoses", { place: null }, journal)).toBe("Ovid, *Metamorphoses*");
  // a page with no translation in its heading is the translator's own: its right column's lines are referred to
  expect(referenceLabel(NS_BOOK.key, "Milton, John/The Fifth Ode of Horace", { place: { kind: "numbers", text: "2" }, facing: "4" }, journal)).toBe("Milton, *The Fifth Ode of Horace*, 4");
  // a title below the work that the label starts from keeps the translation's lines
  expect(referenceLabel(NS_BOOK.key, "Dante/Commedia (with Longfellow’s translation)/Inferno/7", { place: { kind: "numbers", text: "121-6" }, facing: "130-5" }, journal)).toBe("Dante, *Inferno*, 7.121-6 (Longfellow, 7.130-5)");
});

test("referenceLabel: the corpus table, author then pieces", () => {
  expect(referenceLabel(NS_BOOK.key, "Milton, John/Paradise Lost/Book 1", { place: null }, journal)).toBe("Milton, *Paradise Lost*, 1");
  expect(referenceLabel(NS_BOOK.key, "Shakespeare, William/King John/3.1", { place: null }, journal)).toBe("Shakespeare, *King John*, 3.1");
  expect(referenceLabel(NS_BOOK.key, "Rostand, Edmond/Cyrano de Bergerac/Acte 2/Scène 2", { place: null }, journal)).toBe("Rostand, *Cyrano de Bergerac*, 2.2");
  expect(referenceLabel(NS_BOOK.key, "Boethius/Consolatio/Book 3/3m9", { place: null }, journal)).toBe("Boethius, *De consolatione philosophiae*, 3m9");
  expect(referenceLabel(NS_BOOK.key, "Housman, A. E/Last Poems/25. The Oracles", { place: null }, journal)).toBe("Housman, *Last Poems*, *25. The Oracles*");
  expect(referenceLabel(NS_BOOK.key, "Blake, William/Songs of Innocence/A Cradle Song", { place: null }, journal)).toBe("Blake, *Songs of Innocence*, *A Cradle Song*");
});

test("referenceLabel: a passage stands in for every level below the work, a numbered book's too", () => {
  expect(referenceLabel(NS_BOOK.key, "Plato/Republic/Book 6", { place: null, page: runOf("509d", "511e") }, journal)).toBe("Plato, *Republic*, 509d-511e");
  expect(referenceLabel(NS_BOOK.key, "Milton, John/Paradise Lost/Book 1", { place: null, page: runOf("22", "22") }, journal)).toBe("Milton, *Paradise Lost*, 1");
});

test("referenceLabel: a section stands in for the rows' count, dotted onto a numbered book, a run by its digits", () => {
  expect(referenceLabel(NS_BOOK.key, "Cicero/Republic (De re publica)/Book 6", { place: { kind: "numbers", text: "1" }, page: runOf("§9", "§9") }, journal)).toBe("Cicero, *Republic (De re publica)*, 6.9");
  expect(referenceLabel(NS_BOOK.key, "Cicero/Republic (De re publica)/Book 6", { place: { kind: "numbers", text: "4-7" }, page: runOf("§14", "§15") }, journal)).toBe("Cicero, *Republic (De re publica)*, 6.14-15");
  expect(referenceLabel(NS_BOOK.key, "Cicero/Paradoxa Stoicorum", { place: null, page: runOf("§9", "§12") }, journal)).toBe("Cicero, *Paradoxa Stoicorum*, 9-12");
});
test("referenceLabel: under a work headed with its translation, a section names no facing rows", () => {
  const keyes = "Cicero/Republic (with Keyes’s translation)/Book 6";
  expect(referenceLabel(NS_BOOK.key, keyes, { place: { kind: "numbers", text: "2" }, page: runOf("§9", "§15"), facing: "2" }, journal)).toBe("Cicero, *Republic*, 6.9-15 (Keyes)");
});

test("referenceLabel: a Stephanus number wins over the rows' count handed beside it", () => {
  expect(referenceLabel(NS_BOOK.key, "Plato/Euthyphro", { place: { kind: "numbers", text: "1-4" }, page: runOf("2a", "2c") }, journal)).toBe("Plato, *Euthyphro*, 2a-c");
  expect(referenceLabel(NS_BOOK.key, "Milton, John/Paradise Lost/Book 1", { place: { kind: "numbers", text: "3" }, page: runOf("9", "9") }, journal)).toBe("Milton, *Paradise Lost*, 1.3");
});

test("referenceLabel: the line range dots onto a numeral run and commas after a title; a page stands in only for a titled division", () => {
  expect(referenceLabel(NS_BOOK.key, "Milton, John/Paradise Lost/Book 1", { place: { kind: "numbers", text: "254-55" } }, journal)).toBe("Milton, *Paradise Lost*, 1.254-55");
  expect(referenceLabel(NS_BOOK.key, "Blake, William/Songs of Innocence/A Cradle Song", { place: { kind: "numbers", text: "1-4" } }, journal)).toBe("Blake, *Songs of Innocence*, *A Cradle Song*, 1-4");
  // a numbered division stands and the page drops (Screwtape)
  expect(referenceLabel(NS_BOOK.key, "Lewis, C. S/The Screwtape Letters/Letter 12", { place: null, page: runOf("60", "62") }, journal)).toBe("Lewis, *The Screwtape Letters*, 12");
  // a titled division drops, with any numbered level above it, and the leaf stands in
  expect(referenceLabel(NS_BOOK.key, "Blake, William/Songs of Innocence/A Cradle Song", { place: null, page: runOf("22", "25") }, journal)).toBe("Blake, *Songs of Innocence*, pp. 22-25");
  // a line range wins over a leaf one
  expect(referenceLabel(NS_BOOK.key, "Milton, John/Paradise Lost/Book 1", { place: { kind: "numbers", text: "3" }, page: runOf("9", "9") }, journal)).toBe("Milton, *Paradise Lost*, 1.3");
});

test("referenceLabel: under by innermost title alone, a work saying by this title and the part's keeps its title before the innermost", () => {
  const at = { place: { kind: "numbers" as const, text: "254-58" } };
  expect(referenceLabel(NS_BOOK.key, "Tennyson, Alfred/Idylls of the King/Gareth and Lynette", at, journal)).toBe("Tennyson, *Idylls of the King*, *Gareth and Lynette*, 254-58");
  expect(referenceLabel(NS_BOOK.key, "Tennyson, Alfred/Idylls of the King/Gareth and Lynette/A Song", at, journal)).toBe("Tennyson, *Idylls of the King*, *A Song*, 254-58");
  expect(referenceLabel(NS_BOOK.key, "Tennyson, Alfred/Idylls of the King", at, journal)).toBe("Tennyson, *Idylls of the King*, 254-58");
  expect(referenceLabel(NS_BOOK.key, "Tennyson, Alfred/English Idyls and Other Poems/Ulysses", at, journal)).toBe("Tennyson, *Ulysses*, 254-58");
});

test("referenceLabel: by innermost title alone, a day, a commonplace", () => {
  expect(referenceLabel(NS_BOOK.key, "Dante/Commedia/Inferno/7", { place: { kind: "numbers", text: "121-6" } }, journal)).toBe("Dante, *Inferno*, 7.121-6");
  // a day names itself by its date and refers to no locator
  expect(referenceLabel("2021-06-22", null, { place: { kind: "numbers", text: "3-5" } }, journal)).toBe("*Gesta*, 22 June 2021");
  expect(referenceLabel("2021-06-22", "Walk", { place: null }, journal)).toBe("*Gesta*, 22 June 2021, *Walk*");
  // a commonplace stands on its own name; a numbered sub-entry shows its name after a colon
  expect(referenceLabel(NS_COMMONPLACE.key, "Sean's Books/1", { place: null }, journal)).toBe("*Sean's Books*, 1: *The Figure of Beatrice*");
  expect(referenceLabel(NS_COMMONPLACE.key, "Sean's Books/2", { place: null }, journal)).toBe("*Sean's Books*, 2: *Witchcraft*");
  expect(referenceLabel(NS_COMMONPLACE.key, "Notes", { place: null }, journal)).toBe("*Notes*");
  expect(referenceLabel(NS_COMMONPLACE.key, "Notes", { place: null, page: runOf("3", "4") }, journal)).toBe("*Notes*");
});

test("referenceLabel: a root whose page says by title alone is named in no reference; the root itself stands on its title", () => {
  expect(referenceLabel(NS_BOOK.key, "Old English/Beowulf", { place: { kind: "numbers", text: "50-52" } }, journal)).toBe("*Beowulf*, 50-52");
  expect(referenceLabel(NS_BOOK.key, "Old English/Beowulf", { place: null }, journal)).toBe("*Beowulf*");
  expect(referenceLabel(NS_BOOK.key, "Old English", { place: null }, journal)).toBe("*Old English*");
  expect(referenceLabel(NS_BOOK.key, "Old English", { place: { kind: "numbers", text: "1-3" } }, journal)).toBe("*Old English*, 1-3");
  expect(referenceLabel(NS_BOOK.key, "Old English", { place: null, page: runOf("3", "3") }, journal)).toBe("*Old English*, p. 3");
});

test("headings: the first level-one heading is the title; a ## is a section; the directive is top-level only; a title on the first line stands whatever follows it, an empty one gives way to a later title", () => {
  expect(firstHeading("# Title\n\n## Section")).toBe("Title");
  expect(firstHeading("## Section only")).toBe("");
  expect(firstHeading("text\n\n# Later title")).toBe("Later title");
  expect(firstHeading("")).toBe("");
  expect(firstHeading("# *Silver* Nemesis\n```\n# not this\n")).toBe("Silver Nemesis");
  expect(firstHeading("# Alone")).toBe("Alone");
  expect(firstHeading("# \n\n# Real title\n")).toBe("Real title");
  const directives = (md: string): string[] => journalOf({ "bookshelf/W": md }).directives("bookshelf/W");
  expect(directives("# Dante\n\n::: reference\nby innermost title alone\n:::")).toEqual(["by innermost title alone"]);
  expect(directives("> ::: reference\n> by innermost title alone\n> :::")).toEqual([]);
  expect(directives("# Dante")).toEqual([]);
});

test("mdLabel: no stray ] and no newline in a link text, and a fallback for none", () => {
  expect(mdLabel("a ] b\nc", "x")).toBe("a b c");
  expect(mdLabel("", "entry")).toBe("entry");
});

// the range comes in already stanza-shaped ("2.1", "2", "2–3")
const fq = journalOf({
  "bookshelf/Spenser, Edmund": "# Edmund Spenser",
  "bookshelf/Spenser, Edmund/The Faerie Queene": "# The Faerie Queene\n\n## Book I: The Legende of the Knight of the Red Crosse, or of Holinesse\n",
  "bookshelf/Spenser, Edmund/The Faerie Queene/1.1": "# Book I, Canto i",
  "bookshelf/Spenser, Edmund/The Faerie Queene/1.pr": "# Book I, Proem",
});
const FQ = "Spenser, Edmund/The Faerie Queene/";
test("referenceLabel of a canto: book and canto as keyed, the proem's pr, whole stanzas, a run across them", () => {
  expect(referenceLabel(NS_BOOK.key, FQ + "1.1", { place: { kind: "numbers", text: "2.1" } }, fq)).toBe("Spenser, *The Faerie Queene*, 1.1.2.1");
  expect(referenceLabel(NS_BOOK.key, FQ + "1.1", { place: { kind: "numbers", text: "2" } }, fq)).toBe("Spenser, *The Faerie Queene*, 1.1.2");
  expect(referenceLabel(NS_BOOK.key, FQ + "1.1", { place: { kind: "numbers", text: "2–3" } }, fq)).toBe("Spenser, *The Faerie Queene*, 1.1.2–3");
  expect(referenceLabel(NS_BOOK.key, FQ + "1.1", { place: { kind: "numbers", text: "2.8–3.2" } }, fq)).toBe("Spenser, *The Faerie Queene*, 1.1.2.8–3.2");
  expect(referenceLabel(NS_BOOK.key, FQ + "1.pr", { place: { kind: "numbers", text: "1–4" } }, fq)).toBe("Spenser, *The Faerie Queene*, 1.pr.1–4");
  expect(referenceLabel(NS_BOOK.key, FQ + "1.1", { place: null }, fq)).toBe("Spenser, *The Faerie Queene*, 1.1");
  expect(referenceLabel(NS_BOOK.key, FQ + "7.8", { place: { kind: "numbers", text: "2.9" } }, fq)).toBe("Spenser, *The Faerie Queene*, 7.8.2.9");
});

// The Vita Nuova: under the work's `prose by paragraph, verse by line` directive a reference names
// the part of the chapter it is in, comma-joined, never dotted.
const vn = journalOf({
  "bookshelf/Dante": "# Dante\n\n::: reference\nby innermost title alone\n:::",
  "bookshelf/Dante/Vita Nuova": "# Vita Nuova\n\n::: reference\nprose by paragraph, verse by line\n:::",
  "bookshelf/Dante/Vita Nuova/3": "# Vita Nuova, 3",
});
test("referenceLabel places each kind its own way: numbers, a facing column's too, dot onto the deepest numeral, paragraphs stand after it or in brackets after a chapter, words stand after it whatever they open on", () => {
  expect(referenceLabel(NS_BOOK.key, "Dante/Vita Nuova/3", { place: { kind: "numbers", text: "4" } }, vn)).toBe("Dante, *Vita Nuova*, 3.4");
  expect(referenceLabel(NS_BOOK.key, "Dante/Vita Nuova/3", { place: { kind: "paragraphs", text: "para 4" } }, vn)).toBe("Dante, *Vita Nuova*, 3, para 4");
  expect(referenceLabel(NS_BOOK.key, "Dante/Vita Nuova/3", { place: { kind: "words", text: "A ciascun’alma presa e gentil core, 1-4" } }, vn)).toBe("Dante, *Vita Nuova*, 3, A ciascun’alma presa e gentil core, 1-4");
  for (const opens of ["(O voi che per la via, 1", "«O voi che per la via, 1", "1 voi che per la via, 1"]) expect(referenceLabel(NS_BOOK.key, "Dante/Vita Nuova/37", { place: { kind: "words", text: opens } }, vn)).toBe("Dante, *Vita Nuova*, 37, " + opens);
  expect(referenceLabel(NS_BOOK.key, "A/W/Book 2/Chapter 40", { place: { kind: "paragraphs", text: "para 60" } }, works)).toBe("A, *W*, book 2, chapter 40 (para 60)");
  expect(referenceLabel(NS_BOOK.key, "Dante/Vita Nuova/3", { place: null }, vn)).toBe("Dante, *Vita Nuova*, 3");
  expect(referenceLabel(NS_BOOK.key, "Dante/Vita Nuova/3", { place: null, facing: "4" }, vn)).toBe("Dante, *Vita Nuova*, 3.4");
});

// De Doctrina Christiana: all prose, so under `by book, chapter, and paragraph` a reference names
// the book, the chapter and the paragraph, and no part of a chapter.
const ddc = journalOf({
  "bookshelf/Augustine/De Doctrina Christiana": "# De Doctrina Christiana\n\n::: reference\nby book, chapter, and paragraph\n:::",
  "bookshelf/Augustine/De Doctrina Christiana/Preface": "# Preface",
});
test("referenceLabel by book, chapter, and paragraph: the book named as a book, the chapter and its paragraph after it, a titled part and the paragraph alone", () => {
  expect(referenceLabel(NS_BOOK.key, "Augustine/De Doctrina Christiana/Book 2", { place: { kind: "words", text: "chapter 40 (para 60)" } }, ddc)).toBe("Augustine, *De Doctrina Christiana*, book 2, chapter 40 (para 60)");
  expect(referenceLabel(NS_BOOK.key, "Augustine/De Doctrina Christiana/Book 2", { place: null }, ddc)).toBe("Augustine, *De Doctrina Christiana*, book 2");
  expect(referenceLabel(NS_BOOK.key, "Augustine/De Doctrina Christiana/Preface", { place: { kind: "paragraphs", text: "paras 1-2" } }, ddc)).toBe("Augustine, *De Doctrina Christiana*, *Preface*, paras 1-2");
});

const works = journalOf({
  "bookshelf/A/W": "# W\n\n::: reference\nby book, chapter, and paragraph\n:::",
  "bookshelf/A/Y (with Shaw’s translation)": "# Y (with Shaw’s translation)\n\n::: reference\nby book, chapter, and paragraph\n:::",
  "bookshelf/Pius 2/W": "# W\n\n::: reference\nby book, chapter, and paragraph\n:::",
});
test("referenceLabel by book, chapter, and paragraph over other pages: the division's own word, a title in the key left out, the author never taken for it", () => {
  expect(referenceLabel(NS_BOOK.key, "A/W/Book 2. The Art of Signs", { place: { kind: "words", text: "chapter 4 (para 6)" } }, works)).toBe("A, *W*, book 2, chapter 4 (para 6)");
  expect(referenceLabel(NS_BOOK.key, "Pius 2/W/Book 2", { place: { kind: "words", text: "chapter 1 (para 1)" } }, works)).toBe("Pius 2, *W*, book 2, chapter 1 (para 1)");
  expect(referenceLabel(NS_BOOK.key, "A/W/2", { place: { kind: "words", text: "chapter 40 (para 60)" } }, works)).toBe("A, *W*, book 2, chapter 40 (para 60)");
  expect(referenceLabel(NS_BOOK.key, "A/W/Book 2/Chapter 40", { place: { kind: "paragraphs", text: "para 60" } }, works)).toBe("A, *W*, book 2, chapter 40 (para 60)");
});
test("referenceLabel by book, chapter, and paragraph: a numbered book stands and the page drops; a translator's locator keeps its book", () => {
  expect(referenceLabel(NS_BOOK.key, "A/W/Book 2", { place: null, page: runOf("14", "14") }, works)).toBe("A, *W*, book 2");
  expect(referenceLabel(NS_BOOK.key, "A/Y (with Shaw’s translation)/Book 2", { place: { kind: "numbers", text: "5" }, facing: "7" }, works)).toBe("A, *Y*, book 2.5 (Shaw, 2.7)");
});

// Scripture: under the root's `by chapter and verse` directive a book is named plainly
// and its chapter and verse follow a space, as a Bible is referred to.
const bible = journalOf({
  "bookshelf/KJV": "# KJV\n\n::: reference\nby chapter and verse\n:::",
  "bookshelf/KJV/Genesis": "# Genesis",
  "bookshelf/KJV/1 Samuel": "# 1 Samuel",
  "bookshelf/Douay-Rheims": "# Douay-Rheims\n\n::: reference\nby chapter and verse\n:::",
  "bookshelf/Douay-Rheims/Psalms": "# Psalms",
});
test("referenceLabel by chapter and verse: KJV, Genesis 1.3; a range; a chapter; a book; a book whose name opens with a number", () => {
  expect(referenceLabel(NS_BOOK.key, "KJV/Genesis/1", { place: { kind: "numbers", text: "3" } }, bible)).toBe("KJV, Genesis 1.3");
  expect(referenceLabel(NS_BOOK.key, "KJV/Genesis/1", { place: { kind: "numbers", text: "3-5" } }, bible)).toBe("KJV, Genesis 1.3-5");
  expect(referenceLabel(NS_BOOK.key, "KJV/Genesis/1", { place: null }, bible)).toBe("KJV, Genesis 1");
  expect(referenceLabel(NS_BOOK.key, "KJV/Genesis", { place: null }, bible)).toBe("KJV, Genesis");
  expect(referenceLabel(NS_BOOK.key, "KJV/1 Samuel/17", { place: { kind: "numbers", text: "49" } }, bible)).toBe("KJV, 1 Samuel 17.49");
  expect(referenceLabel(NS_BOOK.key, "Douay-Rheims/Psalms/22", { place: { kind: "numbers", text: "1" } }, bible)).toBe("Douay-Rheims, Psalms 22.1");
  /* a root without the directive refers as every book does */
  expect(referenceLabel(NS_BOOK.key, "Dante/Vita Nuova/3", { place: null }, vn)).toBe("Dante, *Vita Nuova*, 3");
});

// Chaucer: under the work's `part titles in roman` directive a tale is named in
// roman after the work's italic title.
const ct = journalOf({
  "bookshelf/Chaucer, Geoffrey/Canterbury Tales": "# Canterbury Tales\n\n::: reference\npart titles in roman\n:::",
  "bookshelf/Chaucer, Geoffrey/Canterbury Tales/The Knight's Tale": "# The Knight’s Tale",
  "bookshelf/Chaucer, Geoffrey/Troilus and Criseyde": "# Troilus and Criseyde",
});
test("referenceLabel under part titles in roman: Chaucer, *Canterbury Tales*, The Knight's Tale, 859-62; a work without it as before", () => {
  expect(referenceLabel(NS_BOOK.key, "Chaucer, Geoffrey/Canterbury Tales/The Knight's Tale", { place: { kind: "numbers", text: "859-62" } }, ct)).toBe("Chaucer, *Canterbury Tales*, The Knight’s Tale, 859-62");
  expect(referenceLabel(NS_BOOK.key, "Chaucer, Geoffrey/Canterbury Tales/The Knight's Tale", { place: null }, ct)).toBe("Chaucer, *Canterbury Tales*, The Knight’s Tale");
  expect(referenceLabel(NS_BOOK.key, "Chaucer, Geoffrey/Troilus and Criseyde/1", { place: { kind: "numbers", text: "1-7" } }, ct)).toBe("Chaucer, *Troilus and Criseyde*, 1.1-7");
});

// Ovid: a book divided into parts a translator titled, its lines numbered on
// through the book; the Remedia's parts stand under the work itself.
const ov = journalOf({
  "bookshelf/Ovid": "# Ovid",
  "bookshelf/Ovid/Ars Amatoria": "# Ars Amatoria\n\n::: reference\npart titles left out\n:::",
  "bookshelf/Ovid/Ars Amatoria/Book 1": "# Book 1",
  "bookshelf/Ovid/Ars Amatoria/Book 1/His Task": "# His Task",
  "bookshelf/Ovid/Remedia Amoris": "# Remedia Amoris\n\n::: reference\npart titles left out\n:::",
  "bookshelf/Ovid/Remedia Amoris/Avoid the Arts": "# Avoid the Arts",
  "bookshelf/Ovid/Fasti/Book 1/Janus": "# Janus",
});
test("referenceLabel under part titles left out: a line is the book's, its part unnamed; the part is named where no line is, and in a work without it", () => {
  const lines = { place: { kind: "numbers" as const, text: "7-8" } };
  expect(referenceLabel(NS_BOOK.key, "Ovid/Ars Amatoria/Book 1/His Task", lines, ov)).toBe("Ovid, *Ars Amatoria*, 1.7-8");
  expect(referenceLabel(NS_BOOK.key, "Ovid/Remedia Amoris/Avoid the Arts", lines, ov)).toBe("Ovid, *Remedia Amoris*, 7-8");
  expect(referenceLabel(NS_BOOK.key, "Ovid/Ars Amatoria/Book 1/His Task", { place: null }, ov)).toBe("Ovid, *Ars Amatoria*, 1, *His Task*");
  expect(referenceLabel(NS_BOOK.key, "Ovid/Fasti/Book 1/Janus", lines, ov)).toBe("Ovid, *Fasti*, 1, *Janus*, 7-8");
});

test("mdLabel keeps a bracket that closes one opened in the label, and drops a bracket that would end the link", () => {
  expect(mdLabel("Silius, *Punica*, 16.[379]", "x")).toBe("Silius, *Punica*, 16.[379]");
  expect(mdLabel("371-[379]", "x")).toBe("371-[379]");
  expect(mdLabel("a]b", "x")).toBe("a b");
  expect(mdLabel("[a]] b", "x")).toBe("[a] b");
});
