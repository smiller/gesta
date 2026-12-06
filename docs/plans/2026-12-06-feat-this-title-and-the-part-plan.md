# A work keeps its title under by innermost title alone (U71)

⌃⌘R on *Gareth and Lynette* copied "Tennyson, *Gareth and Lynette*,
254-58": the Tennyson page's `by innermost title alone` dropped *Idylls of
the King*, a work its parts are cited under, as it rightly drops *English
Idyls and Other Poems* from *Ulysses*.

## Decisions

1. The exception is marked, not the collections: one line on the work's
   page, which overrides the root's directive for the entries below it.
   Marking every collection instead would need 13 Tennyson pages and 4
   Rossetti ones, and Dante would still need the root's line.
2. The line is `by this title and the part's` (asked), read on a work's
   page; a curled apostrophe reads the same.
3. The label keeps the work's title and the innermost one, nothing
   between: "Tennyson, *Idylls of the King*, *Gareth and Lynette*, 254-58".
4. On a work whose author's page does not say `by innermost title alone`,
   opening the work's entry names the line as doing nothing (asked).
5. "Idyls" stands: the 1913 *Works* heads the group "English Idyls and
   other Poems" and lists "ENGLISH IDYLS" in its contents.

## Record
- 16:43 U71 added and started.
- 16:46 Built test-first: a work-level row in `conventions.ts`, the
  work's title kept in `reference.ts`, the open entry's trouble read
  against the pages above it (`surface.ts`, `session.ts`); help and
  glossary. The label over the backup's own Tennyson pages, the line added
  to the Idylls page: Gareth "Tennyson, *Idylls of the King*, *Gareth and
  Lynette*, 254-58", Ulysses "Tennyson, *Ulysses*, 254-58"; with the root's
  line taken away, the line is named.
- 16:47 The directive is held curled and a typed ' read as ’: a reference
  block does not curl what is typed in it.
- 16:48 Verify green; the whole Helium verdict ok (corner, order, bridge, reader).
- 17:04 Hand-checked in Helium; accepted.
- 17:15 The batch review (A42), `/code-review high 78470ee..HEAD`, over
  S36, U39.1, U40 and U71: ten findings, 115,703 tokens (2 input, 563
  cache creation, 110,711 cache read, 4,427 output).
- 17:23 Fixed test-first, each failing first as the review said: a run of
  verses into a heading of another kind names none; a range ending on a
  label of another kind ends at its start; a section under a translated
  work names no facing rows; a section asked with a leading zero is found;
  the sections a refusal names are in order; the Stephanus comment back
  on `located`. The gutter's drawn text read in sections of its own
  (`passages gutter`, `sections gutter`), and each second ⌃⌘R waits on
  its corner. Not changed: Go to section as the only box (decided, S36,
  asked); "no page §9 here" in a book without sections (true as said).
  Findings 2 and 3 reach no entry in the backup: 609 entries hold
  sections, none a plain page label too, none under a translated work.
- 17:31 Hand-checked in Helium; accepted.
- 17:37 The architecture run (A42.2) over tools/out/arch-files.txt: four
  candidates (a page label's kind decided once, Strong; the passage's
  place on one side of the reference seam, and Go to and ⌃⌘R's two
  numbering decisions, worth exploring; one walk per label kind in the
  steps, speculative); 133,906 tokens (2 input, 2,344 cache creation,
  123,834 cache read, 7,726 output).
