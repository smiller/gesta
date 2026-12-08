# A Title box in the Go to row (U73)

Silver Nemesis cannot be reached from the Doctor Who page, nor Ulysses
from Tennyson's, nor The Convent Threshold from Christina Rossetti's: each
sits a level or two below the author, under a book. Hand-made links on an
author page (U70) do not scale to every author.

## Decisions

1. Option B of the mock (`tools/out/mocks/u73.ts`, A the Search row, C the
   bookshelf menu): a Title box after the Go to row's dropdowns, its
   matches dropped under the masthead as the Search row's are.
2. Bookshelf only: no box on the journal or a commonplace.
3. The box stands where the author has more than 20 titles under it, at
   any depth ("if it doesn't fit on one screen", a fixed count rather
   than the window's height); the count is the author's even when the
   dropdowns narrow.
4. The titles searched are those under the deepest page the dropdowns
   stand on: the author's, or a book's once one is picked; a book page
   opens narrowed to itself. A changed Destination is followed.
5. A match: every word typed starts a word of the title, accents and
   case aside, small words counted, or "genesis of the daleks" typed
   whole would find nothing. Every match is listed, in reading order
   (U74, asked: first-word matches had led, which put Silver Nemesis
   before the Third Doctor's Silurians).
6. ⌃⌘J's third press puts the cursor in the box where there is one, and
   so does a click on Go to. ↓ and ↑ walk the matches, Enter or a click
   goes; Escape closes the row, as everywhere; a click outside the row
   empties the box.
7. A title on an entry's first line is read from that line alone: 1,017
   ms over Doctor Who's 385 entries and 617 ms over Cicero's 1,236 before,
   5 ms and 9 ms after; the same title as the whole parse for all 20,597
   entries in the backup.
8. ⌃⌘O, asked for so the box is one chord away: it opens the Go to row
   with the cursor in the Title box, or in the first dropdown where there
   is none; with the row open it puts the cursor back. ⌃⌘J's third press
   stays as it is. O passed through Helium when pressed on a probe page;
   F is Helium's full screen.

## Record
- 12:23 U73 added; mocks A, B and C over Doctor Who, Tennyson and
  Rossetti (`tools/out/mocks/u73/`).
- ~12:45 B picked, every match listed, the threshold a screenful.
- ~13:05 B mocked alone with the answers (`tools/out/mocks/u73b/`).
- 14:18 Started.
- 14:30 Built test-first (`titleBoxModel.ts`, `titleBoxActs.ts`, the
  box in `GotoRow.svelte`, published as `titleBox`); help, glossary,
  layout; Helium section "title box". On a book page "← the author"
  goes to the author's page rather than widening the box in place.
- 14:31 Verify green; the whole Helium verdict ok, the new section
  approved.
- 15:52 ⌃⌘O added (decision 8): chord table, help, glossary, three
  readings in the Helium section.
- 15:56 Verify green; the three ⌃⌘O readings approved, nothing else
  moved.
- 15:57 Accepted; committed.
- 17:14 The batch review, `/code-review high 2d34eb6..HEAD` (A43); 6
  findings, 113,541 tokens (its transcript's last message).
  1. An empty `# ` first line hid a later title: fixed, the whole entry
     read when the first line's title is empty. Its other half, a
     reference-style link, was not real: the parser leaves `[x][1]` as
     text in a whole-entry parse too.
  2. The walk read every page's children from the whole store: now from
     the keys under the scope; Cicero 120 → 26 ms, Rossetti 116 → 21,
     Doctor Who 57 → 5 (titles warm).
  3. A decomposed accent split a word in the marking: fixed.
  4. The row's comment still said the first select is focused: fixed;
     the component's `focusFirst` renamed `focus`.
  5. Titles held across the store's warming: the warm now rereads them.
  6. The published projection sat in the component: moved to the model
     with a test. The key mapping and the pointer's scroll stay there,
     a dispatch and a DOM concern.
- 17:24 Verify green; titles the same as a whole parse for all 20,597
  entries; the hand-check expectations unchanged.
- 17:37 Accepted; the fixes committed.
- 21:38 The architecture run (A43.1) over tools/out/arch-files.txt: 4
  candidates (A, B Strong; C, D Worth exploring), 109,019 tokens (the
  walk's last message).
- 2026-12-08 07:46 A and B picked ("A first, then B"); grilled, every
  recommendation taken (A43.1.1, A43.1.2).
- 07:49 A43.1.1 built: the Go to row owns the Title box. One private
  `show` sets the levels and answers the box; `titleBoxActs.ts` holds
  plain steps over a Title box and the title reader; `held()` comes from
  main.ts; one close-then-go. `gotoRowActs.test.ts` (6 tests) drives the
  row and replaces `titleBoxActs.test.ts`; its reload test failed on the
  old code (`document` in node). Verify green, Helium ok unchanged.
- 08:01 A43.1.1 accepted; committed.
- 08:05 U74 built: matches in reading order only; help and decision 5
  reworded; the Helium step's second "dalek" match is now Dalek, approved.
- 16:52 U74 accepted; committed.
- 16:57 A43.1.2 built: `wordLeads.ts` owns the fold, one split with each
  folded letter's end, both small-word rules and the marks; `rawLead` and
  `titleRuns` gone. Over the backup's 12,805 titles, 209,106 pairs match
  and mark as at HEAD; matching under Cicero 1.6 ms, was 0.5.
- 17:00 A43.1.2 accepted; committed.
- 18:11 A43.1.3 (candidate D) grilled, all yes: Search and the Title box
  share one results list; ↑/↓ stepping stays as it is, already shared; no
  visible change, proved by Helium shots below the masthead, nine states,
  three runs before identical; the pointer-or-keys scroll decision in
  `pickKeys.ts`; "Results list" in the glossary. C kept on W (W8).
- 18:17 A43.1.3 built: `ResultList.svelte` holds the list, the hover rule
  and the scroll; `resultKey` and `scrolledTo` in `pickKeys.ts`. Nine shots
  below the masthead identical before and after; verify green, Helium ok.
- 18:21 A43.1.3 accepted; committed.
