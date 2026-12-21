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
