# Shakespeare's line numbers are the Globe's (U78)

Asked: "make the Gesta Shakespeare line numbers reflect the Folger
Shakespeare line numbers", and fix every reference to Shakespeare they move.

## Decisions

1. The plays take the Cambridge edition's text and numbering (Clark and
   Wright, 1863–66; the Globe's numbering), from Project Gutenberg's text
   of it, one row a printed line, a line shared between speakers one
   number (`⟨…⟩` rows). Folger's text was built first and refused: its
   numbering gives a word carried onto the next printed line a number of
   its own (2,011 in the plays), and neither keeping that row nor joining
   it with a skipped number was wanted (asked).
2. The MIT scene locations stay in the scene headings (asked).
3. The edition's scene divisions decide the entries; a scene's location is the
   MIT scene its opening words open, found by matching the words.
4. Prologues, choruses and inductions keep Gesta's names: a prologue or an
   act's chorus `<act>.0`, an induction's scenes `0.<n>`.

## Measured

- Hamlet: every scene longer in Folger, 4,175 lines against 4,011, 1 to 42
  a scene (Folger's XML against the backup): Folger's prose lines are
  shorter, and it has passages the MIT text lacks.
- Folger numbers each part of a line split between speakers apart
  (Hamlet 1.1.4 "Barnardo?", 1.1.5 "He."), as the app does.
- 32 of 37 plays divide their scenes as Folger does, apart from prologues,
  choruses, inductions and epilogues. The old import ran 1H4 3.3, Cym 2.3
  and Tro 5.11 into the scene before, a `**Scene III**` row and the
  location kept inside; 2H4 act 4 and H8 act 5 divide otherwise.
- The import adds and overwrites, never deletes: an entry Folger has no
  scene for (2H4 4.4, 4.5; H8 5.5) is removed by hand.
- 380 links to Shakespeare in 292 journal and commonplace entries.

## Record

- 22:12 U78 added, U78.1 (the text) and U78.2 (the references) under it;
  U78.1 started. All 42 of Folger's XML files downloaded (37 of Gesta's
  plays, its three poems, the Sonnets; The Two Noble Kinsmen and The
  Phoenix and Turtle, which Gesta lacks).
- 22:32 The 37 plays converted (tools/out/folger/convert.py): 771 entries,
  111,603 lines, each line's number and words Folger's as the app's
  numbering reads them (check.ts). Folger's All's Well numbers its
  Epilogue's first two lines both EPI.1; the second is made EPI.2. Folger's
  `, aside` after a speaker's name loses its comma. Scene locations matched
  by opening words (headings.py). The 363 links into the plays re-pointed
  (refs.ts): 337 replaced with their quotation, 26 as a link alone (no
  quotation after the link, a quotation without its fence, or one the
  reader corrected); 272 entries change, only in link lines and quoted
  lines. Open: Folger's 2,011 carried-down words, the poems.

- 2026-12-13 09:05 — The Cambridge build. 34 plays from Gutenberg's
  transcription (tools/out/folger/cambridge.py) agree with every printed
  margin number; where the transcription's layout cannot say which lines
  share a number, a stretch between two printed numbers is settled (476
  half-lines shared, 102 numbers skipped where Gutenberg rewrapped prose,
  41 carried words and 27 rows joined, 28 shared lines counted apart).
  Volume 9 (Antony, Cymbeline, Pericles) exists only as an OCR scan whose
  margin numbers are cut off from their lines: the MIT rows are kept and
  numbered by the scan's collation notes ("196. Burn'd]"), about one per
  five lines (v9.py); Pericles' act 2 to 5 prologues, missing from the
  MIT text, come from Gutenberg #100. Speakers carry the MIT names, by
  word alignment, with a hand table where the MIT text clips them
  (speakers.py). 771 scenes, 106,953 lines: the app's parser reads every
  one at the edition's number (check.ts). References: 337 whole, 26 link
  only, none unmapped, 265 files. Open: whether the 1863–66 numbers are
  the Globe's in prose (Merchant 4.1 "quality of mercy" is 179 in the
  print, commonly cited 184), epilogues as entries, the poems.
- 12:19 — Asked: renumber to the one-volume Globe where it differs;
  epilogues as their own entries, headed "Epilogue"; the poems stay. The
  Globe (Macmillan 1866, archive.org aba6868.0001.001.umich.edu) prints
  171 and 180 in Merchant 4.1, putting "The quality of mercy" at 184
  against the Cambridge's 179: its narrower columns break prose into more
  lines. Plan: re-break prose rows at the Globe's lines (its word
  positions tell a verse turnover, set right, from prose) and settle the
  numbers against its margin numbers.
- 12:59 — The Globe build (tools/out/folger/globe_ocr.py, globe.py): the
  Cambridge rows re-broken at the scan's printed lines (a turned-over end
  told by its indent, ≥ 0.075 of the column; a hyphen-broken word kept
  whole on the second line), each scene settled against the scan's margin
  numbers. Numbers kept: those best agreeing with the count from the
  scene's top (a line of disagreement costs 0.6), so a number printed a
  line off (Merchant 1.3's 160) is left out. The Cambridge's skipped
  numbers dropped, its shared half-lines kept (dropping them met 88.3% of
  held-out numbers). Every second kept number held out: 3,470 of 3,557
  met (97.6%). 7,478 of 8,142 numbers read kept; 771 scenes, 111,228
  lines, 0 differ (check.ts); references 337 whole, 26 link, 0 unmapped,
  269 files. Folder ~/Desktop/gesta-imports/gesta-shakespeare-globe.
  Found: the Globe's printed numbers do not always count its own lines
  (Much Ado 2.3: 12 lines from 200 to 210, 8 from 210 to 220).
- 19:06 — Imported and backed up by the user. The backup matches the
  folder: 1,077 files, every one identical (cmp). Left in the backup and
  not in the folder: the poems alone (the Sonnets, Venus and Adonis,
  Lucrece, A Lover's Complaint, the Funeral Elegy), as asked.
