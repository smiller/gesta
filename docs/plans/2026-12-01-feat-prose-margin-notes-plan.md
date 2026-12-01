# A margin-note in a prose block stays in the text (U39.1)

Found on U39's sample, Book 1 §§1–7 of Miller's *De Officiis*: his margin
summaries as `::: margin-note` before their row stood in the left margin
beside the Latin at 1500 px, in the text above the row at 1200 and 900 px.
The reader: "can we default to putting the notes above the text in
italics rather than as margin notes?" Mocked on the real page
(`tools/out/officiis/mock/above.html`: A a margin-note held in the text,
B a row with the summary in the English alone, C an italic paragraph
between prose blocks, each at 1200 and 1500 px); the reader picked A.

## Decisions

1. A margin-note inside a `::: prose` block is always drawn in the text,
   above the row it heads, as one in a grid's card is (asked: A).
2. Verse keeps the margin form: Donne, Golding and Chaucer stand beside
   their line. No margin-note in the backup sits in a prose block
   (MEASURED, a scan of the backup's pages), so no page changes but the
   import's.
3. Miller's references in the Latin margin are notes after the row, not
   margin-notes (asked: "notes after the row").

## Record
- 15:47 Built test-first: `heldInText` in `src/editor/margins.ts` (a grid's
  card or a prose block); the Helium section `margin-note` reads a prose row
  of `fixtures/margins-prose.md` at 1500 px; help.
- 15:50 Helium `margin-note`: the prose row's note "text" at 1500 px; the
  note between paragraphs 14.8em where it was 15em, the fixture's paired
  block widening the commonplace; verse unchanged. Corner approved after
  reading the whole diff (that one reading). Verify green.
- 15:55 Sample folder `gesta-officiis-sample` rebuilt (the §6 reference a
  note): round trip and corpus clean; headless, all seven summaries in the
  text at 1500, 1200 and 900 px.
- 18:08 Imported and backed up; in Helium the summary reads above §1's row in italics (after a reload of a tab older than the build). Accepted.
