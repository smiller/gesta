# Search shows up to 10,000 matches (U75)

Asked: "why do we limit to the first 200 search results?", then option 1,
measure and raise the cap.

## Decisions

1. The cap is 10,000 (asked, from the table below): every word with fewer
   occurrences is listed whole; the slowest answer is about 0.65 s.
2. The cap line keeps its words, the number written with a comma:
   "Showing the first 10,000 matches — narrow your search." (asked).

## Measured

Headless Helium on the reader's Mac, the backup's 20,598 entries in a
scratch profile, scope Everything, after a warm-up query; the time from
the query typed to the list drawn, the box's 150 ms wait included
(`tools/out/u75time.ts`, two runs a few minutes apart within 35 ms):

| cap | scipio (1,288) | dalek (6,548) | the |
|---|---|---|---|
| 200 | 231 ms | 215 ms | 198 ms |
| 1,000 | 331 ms | 264 ms | 229 ms |
| 5,000 | 381 ms | 430 ms | 364 ms |
| 10,000 | 381 ms | 546 ms | 664 ms |
| 20,000 | 363 ms | 551 ms | 1,481 ms |

↓ took 17–31 ms a press at every cap. The first search after a page load
took 0.9 s at every cap. A 10,000-row list's scroll is not measured.

## Record

- 18:52 U75 built: `SEARCH_CAP` 10,000, its comment the measurement; the cap
  line's number with a comma; Search.test expects it.
- 18:54 The page as built, over the backup: scipio 1,288 rows in 379 ms, dalek
  6,548 in 564 ms, the 10,000 and the cap line in 669 ms. Verify green.
- 19:38 U75 accepted; committed.
