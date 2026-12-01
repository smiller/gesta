# Section numbers: ⟨§9⟩ a section ⌃⌘G goes to and a reference cites (S36)

Found building U35's sample, the Republic's Book 6 from Keyes's Loeb: a
digit label `⟨9⟩` is a printed page, so the gutter drew "p. 9", ⌃⌘G asked
Line and Page, and ⌃⌘R on section 9 cited "6.1", the row. The reader: "the
section numbers are section numbers, not page numbers ... like Stephanus
numbers". Designed on the real page (mock `tools/out/cicero/mock/sections.html`,
Book 6 at 1200 and 900 px: the top, the Dream's heading, §15 mid-row, scrolled,
⌃⌘G landed and refused; the gutter drawn bare and marked); every decision
below the reader's.

## Decisions

1. A section is marked in the text `⟨§9⟩`, before the word it begins on: the
   label says what it is wherever the row goes (asked: option a, of a mark,
   a directive on the work's page, or the book in the label).
2. The gutter draws it bare, `9` (asked: A of bare and `§9`). The `§` shows
   only in markdown mode and the stored text.
3. ⌃⌘G on an entry holding sections has one box, "Go to section" (asked);
   `15` or `§15` lands on its label; a section not there is refused, "no
   section 30 — the sections here are 1–4, 8–29" (asked: "yes").
4. A reference over sections names them in place of the rows' count, dotted
   onto a numbered book, `6.9`, a run `6.9-12` with the hyphen ranges already
   use (asked); read over the rows quoted, as Stephanus numbers are.
5. The title in a reference stays the entry's name, all in italics (asked).
6. `GLOSSARY.md`: Section number, beside Stephanus number.

## Record
- 08:2x Built test-first: `SECTION_SRC` in the grammar; `src/model/sectionNumbers.ts`
  (a label's digits, an ask with or without §, a run "9-12", the entry's
  sections as runs "1–4, 8–29"); a section's label carries `data-section`,
  which the gutter draws; ⌃⌘G's one box and `noSection`; a reference reads its
  sections over the rows it quotes and dots them onto the book. Help and
  glossary. Corpus over the backup: the same 65 round-trip differences as
  HEAD, reports identical.
- Helium section `sections` (verse.ts): four rows of Keyes's Book 6; the
  gutter `9 14 15`, none in a note; Go to section `15`, `§9`, `14`; `30`,
  `xiv` refused; ⌃⌘R `6.9` and `6.14-15`.
- Import folder `~/Desktop/gesta-imports/gesta-cicero-republic-6`, rebuilt
  with `⟨§N⟩`: round trip and corpus clean, 42 of 42 rows level at 1000 and
  1400 px; ⌃⌘G lands on 9, 15, 29, §16 and refuses 30 in the words above;
  ⌃⌘R on section 9 cites `6.9`.
- 08:4x Asked: "can we also have the | in the English ... can we look at
  starting a new para with a new section". Mocked
  (`tools/out/cicero/mock/variants.html`: as now, A the label in the English
  too, B a row at each section, C both; A drew the English's number in the
  left gutter beside the wrong Latin line). The reader: C. Built: a section
  labelled in both columns is named once in a refusal (`sectionSpans`,
  test first); the import folder rebuilt with a row at each section (49 rows,
  each section opening a row in both columns; seven sections that began
  mid-paragraph placed in Keyes's English by reading it against the Latin);
  Helium `sections` rewritten in that form, the refusal reading "9, 14–15".
- Kept (asked): the Loeb's chapter numerals stay in the text as printed,
  since chapters and sections drift apart (chapter XVIII holds sections 18
  and 19); ⌃⌘G goes by section alone, no chapter box ("keep chapter refs in
  text, but only goto a section").
- Verify green: 1923 tests, code health none below HEAD, 65/65 hooks, the
  corner approved after reading its whole diff (the doubled gutter labels,
  the longer selection from 14 into 15).
