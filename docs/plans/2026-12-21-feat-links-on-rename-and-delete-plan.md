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
