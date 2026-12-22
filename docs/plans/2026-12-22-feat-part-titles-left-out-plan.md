# U127 — Ars Amatoria and Remedia Amoris, a page for each part

Asked: Book N of the *Ars Amatoria* is divided into subpages, "instead of
starting with a table of contents followed by the entries all on one page";
then yes to the setting, and to the *Remedia Amoris* as well.

## Decisions

- A page for each part, under Kline's title, in his order; the Book's page is
  the list of them. Line numbers run on through the Book. Mozley's notes are
  numbered from 1 on each page.
- A reference to a line does not name the part: `part titles left out`, a
  directive on the work's page. The part is named where no line is, since the
  reference would otherwise name the whole work.
- Given up: a selection from one part into the next, and ⌃⌘G beyond the part.

## Record
- 13:45 — the directive built test-first; the help and the glossary name it.
- 13:55 — `npm run verify` passes. The import folder: 73 part pages, 5 work pages, 15 files whose 45 links move; every line and note of the old pages is on the new ones, in order. Played headless on the real pages: *Write and Make Promises* 459 refers as "Ovid, *Ars Amatoria*, 1.459", *Don’t Weaken* 689 as "Ovid, *Remedia Amoris*, 689".
- 13:42 — imported, 93 of 93 match the backup; accepted.
- 13:59 — undone, asked: a part per page keeps ⌃⌘G and a selection inside the part. The pages go back to one a Book, the directive is taken out, and the contents links of these two works, both Metamorphoses and the Fasti go to their headings. That was the smaller answer to the first trouble: 2 of 73 contents links looked for a first line that carries a note number.
- 14:05 — imported, 56 of 56 match the backup, 0 links lost; the 73 part pages gone from the app by a console script (the reader zip has none); accepted. Their files stay in `current/` until the tab’s next backup: a tab’s first run after a reload may not delete.
