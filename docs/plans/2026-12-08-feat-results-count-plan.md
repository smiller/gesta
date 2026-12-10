# The count heads the results list (U76)

Asked: "Can we also put the number of search results at the top of the
list rather than the bottom?"; then "title too. Let's keep them as
consistent as possible."

## Decisions

1. The count is pinned at the top of the list and stays in view while it
   scrolls (B in `tools/out/u76mock/index.html`, asked); the keys never
   walk a row under it.
2. A capped answer heads the list with "Showing the first 10,000 matches —
   narrow your search."; nothing stands at the foot (asked).
3. "1 match", "1,288 matches"; no match keeps its own line and no count
   (asked).
4. The Title box shows the same count, "22 matches" (asked: "title too",
   "as consistent as possible").

## Record

- 19:41 U76 built: `resultCount.ts` words the count; the results list's
  heading line pinned with a scroll padding of its height; a Helium
  section "results list layout" reads the active row in view after ↓ 25
  and ↑ 12, and read it out of view with the padding taken away.
- 19:45 Verify green; corner approved after reading its diff (count lines on
  four Search readings, the new section). Over the backup, as built: scipio
  "1,288 matches", the cap line on "the", "1 match", Title box "22 matches".
- 19:51 U76 accepted; committed.
- 20:01 Batch review 14e015b..d026024 at high: 6 findings, 116,711 tokens.
  Fixed: the help's stale "first 200" (a help test now names the cap);
  the scroll padding taken from the count's measured height, a Title box
  reading added; the warm's re-read keeps the active match by key and asks
  for the focus before redrawing. Not reproduced: a new answer kept the
  scroll (read in Helium on both lists). Kept as mocked: the double rule.
- 20:06 A44 accepted; committed.
- 20:27 Architecture run (A44.1) over 14 files: 4 candidates; the walk 113,522 tokens.
- 20:54 A44.1.1 (candidate A, Q1-Q9 "yes"): src/ui/resultsListModel.ts holds
  both lists' rows, active row, count and empty lines; resultCount.ts and
  the Title box's walk helpers folded in; both publish one list shape.
  ↓ over 10,000 rows took 21-23 ms when the component read the list whole,
  16.6 ms through derived rows, as before (`tools/out/walktime.ts`). The
  first derived scroll missed a new answer after a scroll; the layout
  section's readings caught it, and the scroll now reads the list.
- 19:50 A44.1.1 accepted; committed.
- 21:49 A44.1.2 (candidate B, Q1-Q6 "yes"): src/store/indexBuild.ts
  holds the index build, made in main.ts with the page's schedule, the
  Dexie keeper and the hide event; Search hears its steps, finish and
  failure and keeps the progress line. Its tests pin one build, the two
  step lengths, the keep and the retry; a failed build's line is tested in
  searchActs.test, its globals and keeper mock gone. First search after a
  load 1,096 and 1,032 ms against 1,321 and 1,010 (`tools/out/u75time.ts`).
- 22:03 A44.1.2 accepted; committed.
