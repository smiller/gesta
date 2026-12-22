# U98 + U99 — Links when an entry is renamed or deleted

Asked: a tagged entry's rename should update every link to it, wherever it
is; a delete should first tell which other entries link to the entry, their
links left in place.

## Decisions

- A tagged entry is renamed by `relocate`, the route commonplaces and books
  take; its own route, which changed its day's link alone, is gone. With it
  come: the count of links updated, a link that could not be rewritten named
  in an error, and its pictures renamed for the new name.
- Only the day's own link takes the new name as its label; a label elsewhere
  is left, as a commonplace's is.
- The delete's question lists the linking entries by their search label, one
  to a line, five at most and "and N more". The parent's page, or the day,
  is not listed: its link goes.
- An address in code or plain text is not a link, and is not counted.

## Record

- 17:33 — Both built test-first. The Helium step "a long entry renamed,
  scrolled" read the window's scroll, which the new alert moves by its own
  height to hold the text still (900 to 950, the line at 303 to 304 px); it
  reads the text's place now.
- Found, not asked: a link alone in a list item leaves an empty bullet when
  its entry is deleted (S39).
- 17:42 — S39 (asked: yes): a list item emptied by the delete goes with its
  link, and a list emptied of its last item; an item with more in it stays.
- 17:58 — The review, /code-review high c6cc4e1..HEAD: 335,576 tokens
  (2 input, 4,218 cache creation, 327,774 cache read, 3,582 output), two
  findings, both reproduced and fixed. A rename by capitals only, or to the
  old name and an apostrophe, said links were left when none was; the
  delete's question left out a link by full URL. One reading serves both now:
  the key each link names. A link around a picture is counted too, and an
  address in code or plain text no longer reads as a link not updated.
- Found, not asked: the parent's page, or the day, is left out of the
  delete's question because its link goes, but a link there by full URL or
  around a picture stays. The backup holds none of either.
- 17:59 — Found, not asked: an entry renamed by its capitals only
  loses its file in the backup at the next run, the sweep taking the old
  name for a stale file on a disk that ignores case; the run after writes it
  back. Older than this batch; on the side list.
- 18:10 — S40 and S41 built test-first (asked: yes, before the architecture run).
  - S40: worse than first read. Under an entry renamed by its capitals, its
    sub-entries' files went too, the folder keeping its old capitals. A name
    changed only in its capitals now has its old file removed just before the
    new is written, and its folder if that empties it, only where the
    reconcile may delete; the sweep compares names without their capitals. A
    folder holding a file not ours keeps its old capitals, and loses nothing.
    Measured over real files on this disk through a node stand-in for the
    folder; Helium's own folder access is the hand-check's.
  - S41: the parent's link by a full URL to this copy of the app goes; a link
    around a picture goes and the picture stays, as does a picture beside a
    link in the same paragraph, which went with it before. A link to another
    copy of the app is left. Played in Helium.
- 18:20 — The architecture run over the batch's 18 files: 263,538 tokens
  (2 input, 4,369 cache creation, 252,934 cache read, 6,233 output), five
  candidates: 1 one reading of a link that names an entry (Strong), 2 the
  panel as one module (Strong, for the frame), 3 the shortcuts panel's acts
  out of main.ts, 4 names on the backup's disk decided once, 5 an entry's
  move as its own module (Speculative). Two bugs on the side list: S42, S43.
- 18:34 — The run's candidates decided (grilled in two rounds, "yes" to each):
  1 and 2 built, S42 with them; 3, 4 and 5 set aside.
  - Candidate 1: src/store/entryLinks.ts, given an entry's key, finds, moves,
    removes and relabels the links to it and to what is under it; refile.ts
    is gone. Decided: a link to another site or another copy of the app is no
    link to the entry; a rename rewrites a full URL to this copy as its short
    address, and a link around a picture; a heading's change relabels the
    parent's link however its address is spelled. "Not updated" now means a
    write that failed or a text that does not parse. The old test for such a
    text held one that parses, and no link; it has a real one now.
    Over the backup's 22,612 entries, finding and rewriting: Shakespeare's 302
    linking entries 320 ms before, 267 after; Horace's 91, 227 and 225.
  - Candidate 2: the frame is one rule in ui.css. All 509 computed values of
    each panel, and its place, read the same in Helium before and after.
  - S42: a name standing in other capitals is taken, for a new entry, a
    selection's, a rename, an author re-filed and a typed address; an entry's
    own capitals can still change. The backup refuses such a pair and names
    both. None in the backup. An unknown commonplace opened by an address in
    other capitals and typed into can still make one, which the backup then
    refuses.
- 18:52 — The review, /code-review high c923123..HEAD: 268,800 tokens
  (2 input, 14,742 cache creation, 249,525 cache read, 4,531 output), five
  findings, each reproduced by a failing test and fixed.
  - A move into an entry holding a sub-entry of the same name in other
    capitals made the pair S42 forbids: met as that one now, a twin or refused.
  - A link over a line break, or around a page label, was part rewritten and
    reported updated; an emptied paragraph with a line break was left. A run
    of a link now holds its breaks; a page label is kept, as a picture is.
  - The backup removed every file renamed by capitals before writing the
    first: one file at a time now, or one renamed folder, which must empty to
    take its new capitals. A run stopped inside a folder leaves its files out
    of current/ until the next.
  - A folder a stray file keeps in its old capitals had all its files deleted
    and written by every run: 51 written for one change, now 1, measured over
    real files on this disk.
- 19:02 — S43 (asked: yes): shortcuts saved in one tab were not seen in another
  until a reload. Played with two tabs before the change: the table stood
  as this tab had read it, and the new code found "No matches." The panel
  reads the stored table at each opening now, and the read at launch is gone,
  nothing using it before. Not covered: a panel already open while the other
  tab saves lists the new table at its next opening; and lines typed and not
  saved are kept over a reopening, so saving them replaces what the other tab
  saved.
- 19:08 — The review, /code-review high a1ba8c4..HEAD: 127,975 tokens (2 input, 11,204 cache creation, 115,170 cache read, 1,599 output), one finding,
  confirmed by reading and not yet fixed: at ⌃⌘S a storage that cannot be
  read is taken for an empty table, dropping the shortcuts this tab had
  listed. To do: only a table that was read replaces them, and the edit box
  does not open by itself on one that was not. Whether Helium can refuse
  storage to a page already open is not known.
- 19:11 — The finding fixed (asked: yes), played failing first. A table that
  cannot be read leaves the listed shortcuts standing; a tab that never read
  one says "Shortcuts could not be read — reload."; the edit box opens on
  neither, Edit saying so in an alert, and opens on the stored lines once
  storage answers. Storage was refused by the step; whether Helium itself
  does so to an open page is still not known.
- 19:20 — The architecture run over S43's and A52's five files: 170,713 tokens
  (2 input, 3,497 cache creation, 163,618 cache read, 3,596 output), three
  candidates, none decided yet: 1 the shortcuts panel's acts and table as a
  module beside the bookmarks' (Strong; set aside twice before, S43 and A52
  having since added to the block), 2 one way for a step to refuse storage
  or the clipboard, 3 the steps' leftovers of a second adapter (both Worth
  exploring). Two bugs on the side list: S44, S45.
- 19:30 — Candidates 1 and 3 built (asked: "fix 1 with 3 alongside"); 2 set
  aside.
  - 1: src/ui/shortcutActs.ts holds the panel's acts and its table, given its
    storage, the session and the panel, as the bookmarks' acts are; one
    module, the table having one caller. main.ts 604 lines to 533. Nine node
    tests; S43's fault and A52's, each put back, fail the test named for it.
  - 3: the steps' leftovers went, more than the run named: #page,
    #pagesearch, #pagelines, #pagegoto, #pagetitle, #pagegutter and
    #bookspanel, none drawn by the app, found by listing every selector the
    steps ask for that nothing in src/ holds.
  - The whole Helium run reads as the approved copy, nothing approved.
- 19:39 — S44 and S45 (asked), played failing first.
  - S44: "storage full" is said only where the browser says so; any other
    failed write of the shortcuts or the Line numbering choice reads
    "shortcuts not saved", "line numbers not saved", as a picture's does.
  - S45: the Line numbering error goes at the next choice kept. The choice's
    storage is src/store/lineInterval.ts, out of main.ts.
- 19:44 — The review, /code-review high bf53315..HEAD: 164,108 tokens (2 input, 4,739 cache creation, 158,389 cache read, 978 output), no findings.
- 19:48 — The hand-check's backup half read in the real folder, Books renamed to
  books and back: the Books folder and its files all born 18:58:39, their
  links and sizes right, none left in other capitals.
  - S46, found reading it and fixed, its test failing first: capitals changed
    and changed back, with only a run between that may not delete, left the
    backup the middle name's text, the old name's record standing.
