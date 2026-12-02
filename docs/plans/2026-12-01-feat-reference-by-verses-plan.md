# A reference on prose under a heading of verses names them (U40)

Found on Comfort's Chrétien (U38): ⌃⌘R on Lancelot's comb passage copied
"Chrétien de Troyes, *Lancelot*" with no locator, the passage standing under
a `## Vv. …` heading. The reader: "It feels like the reference should at
least say \"from vv. 1369–1552\"."

## Decisions

1. A passage running through two headings of verses is one range, the
   first heading's start to the last's end: "vv. 1369–1660" (asked:
   "collapse is fine").
2. Only a `## Vv. a–b` heading names a place, and only where nothing else
   numbers the passage (asked: "(a) for now"); a `##` of another kind
   ends the run. The backup holds the form on Chrétien's pages alone
   (MEASURED, a grep of the backup's `## V` headings).
3. The place is words after the title, as a chapter's name is:
   "Chrétien de Troyes, *Lancelot*, vv. 1369–1552".

## Record
- 19:21 Built test-first: `versesSpan` in `src/editor/reference.ts`, the
  last resort of a book's place; help beside "a passage with neither".
  Headless ⌃⌘R on the backup's Lancelot: "Some one had forgotten … gilded
  ivory." reads vv. 1293–1368 (the sentence stands under that heading, not
  1369–1552 as the item said); "I am sure … belonged to the Queen."
  vv. 1369–1552; the comb sentence to "talking thus," vv. 1293–1660.
- 19:24 Verify green; the whole Helium verdict ok.
- 19:26 Hand-checked in Helium; accepted.
