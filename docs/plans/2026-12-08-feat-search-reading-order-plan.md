# Search in reading order (U77)

Asked: Search's matches under Doctor Who came alphabetically (Eleventh,
Fifth, First Doctor) while the Title box's follow the author page; "they
should be sorted the same way."

## Decisions

1. Across commonplaces and authors, name order as now; within each, the
   order its pages list (asked).
2. Inside a book exactly the Title box's order: a page's list, or a page of
   unlisted dated sub-entries newest first (asked).
3. Days stay newest first; a day's own sub-entries follow the day page
   (asked).
4. One walk, `src/store/readingOrder.ts`, for Search and the Title box;
   W8 keeps the other callers and its ⌃⌘, ⌃⌘. question (asked).
5. Search keeps its order until a key or a page it read the order from
   moves.

## Record

- 20:15 U77 built. Over the backup (`tools/out/u77order.ts`, node): all
  12,805 namespace keys once, the Title box's order for Doctor Who, Cicero
  and Christina Rossetti; the walk 257 ms against 9 ms by name. In Helium
  as built: "silver" under Doctor Who meets the Doctors First to Fifteenth
  in the page's order, 308 matches; searches as fast as before (381, 533,
  698 ms); the first search after a load 941 and 1,003 ms against 798 and
  832 ms.
- 20:19 Help says Search follows the pages' order, the days newest first.
  Verify green; no Helium reading moved.
- 20:22 U77 accepted; committed.
