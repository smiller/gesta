# U93 + U92 — Search results as a page; close matches

Asked (U92): Sayers, *Gaudy Night*, 15 quotes *Religio Medici* with other
punctuation, "embraces" for "imbraces" and a clause left out; a search for
her wording should find Browne's. Asked (U93): the results as a page, so
several can be opened in tabs; "if it would be simpler to build this first
and then change search results for both versions that's good too".

## Decisions

- Close matches shown always, for a query of three words or more, below the
  exact ones; thresholds measured before they were fixed; a passage link
  stays exact (asked: "1 always; 2 yes, measure first; 3 keep exact").
- The close rule (measured over 4,005 queries drawn from the backup, the
  matches judged by hand: ≥0.8 coverage 20/20 real, 0.75–0.8 9/10, below
  about half): 75% of the query's words covered, a word counting in a run
  of three matched words in order, or a rare word (on ≤1% of bookshelf
  pages) within 8 words of one; words equal by case, by old spelling
  (u=v=w, i=j=y, e dropped, a doubled letter once), by one letter in five
  or more, or as a split compound; up to 40 words skipped between runs;
  an inner apostrophe joins a word ("strain'd" = "strained").
- Speed: a page is a candidate only through one of the query's four
  rarest words found on ≤5% of pages, and only the text around that word
  is read; over 4,005 queries median 21.9 ms, p95 146.8, max 364 (node,
  `tools/out/near/fast.ts`); its index built in 22.9 s there.
- The results list: option A, close matches under their own heading row; the count
  line names both ("1 exact match · 5 close matches") with "Open as a page"
  on its right (asked: "1. A, not B").
- The page: option A, "Exact matches" then "Close matches", each row its
  full label (asked: "also A, not B"; "Matches" => "Exact matches").
- The page has its own address, the query and the scope in it (asked: "3.
  yes").
- ⌃⌘A, from the search row, opens the page in a new tab ("notionally 'open
  ALL links on their own tab'"); ⌃⌘G stays the go to toolbar everywhere
  ("I'd also like ⌃⌘G to still be able to open the goto popup even in
  search results"); ⌃⌘P is Helium's own new tab.
- No ⌘-key differing from its ⌃⌘-key (asked). In the results list every Enter
  follows the active row, as now; on the page Enter follows it in this tab,
  ⌘-Enter and ⌃⌘Enter open it in a new tab; a row is a link, ⌘-click a new
  tab ("go").

## Record
- 11:25 — U93 built test-first: the page's address (`#search?q=…&in=…`,
  src/store/nav.ts) and the scope's word in it (src/ui/searchModel.ts), the
  page in the entry's place (ResultsPage.svelte), the search row driving it,
  its address rewritten in place as it answers; ⌃⌘A; on the page only the
  chords needing no entry act; Escape keeps the page's query. Headless
  Helium (section "search results page"): two faults found and fixed — the
  keys left the search box when the page opened from the results list, and a
  row's passage went unselected while the page still hid the entry.
- 11:45 — U92 built test-first: src/store/closeWords.ts, nearIndex.ts,
  nearBuild.ts, closeMatch.ts, closeResults.ts; the search row answers exact
  rows, then close ones; an answer owed to an earlier query or scope is
  dropped. Results list: a divider row before the close rows; the page: an
  Exact matches and a Close matches section.
- 11:55 — headless Helium over the backup's real pages (tools/out/u92/probe.ts):
  Sayers's wording of Religio Medici 1.44 and 2.6 finds them as close
  matches; Enter on 2.6 selects its passage; "quality of mercy is not
  strained" finds The Merchant of Venice 4.1 as a close match, its link
  selecting "quality of mercy is not strain’d".
- 11:58 — the whole backup (22,612 entries) in a fresh profile
  (tools/out/u92/whole.ts): first close answer after launch 19.4 s, second
  launch 11.1 s, the next query 0.2 s; heap 1,360 / 1,530 MB. The index's
  own share in node (tools/out/u92/memory.ts): 50 MB over the rows' 904 MB,
  built in 11.0 s.
- 12:00 — Helium section "close matches" added; Code Health restructure of
  searchActs.ts, closeMatch.ts and nearIndex.ts to 10.
- 12:10 — after the restructure, over the same 4,005 queries
  (tools/out/u92/compare.ts): the same matches as the prototype, median
  35.8 ms, p95 190.7, p99 277.2, max 770 (before it: 35.3, 185.6, 268.8, 447).
- 12:40 — asked: exact answers first, close after? They were already. But on
  the whole backup (tools/out/u92/exact.ts), HEAD's build against this one,
  a query typed while a close answer was owed got its exact rows in
  362–473 ms against HEAD's 197–215: the close build ran in back-to-back
  50 ms steps. With 12 ms steps: 283–292 ms; the first close answer after
  launch 11.5–11.9 s against 9.3–9.6. Kept 12 ms.
- 12:43 — A46, /code-review at HIGH over 0a5f1f1..HEAD: five findings,
  186,641 tokens (2 input, 7,872 cache creation, 174,237 cache read, 4,530
  output), 521 s. All five held: a page opened afresh lost a book's scope
  (played on the backup: in=bookshelf/Browne, Thomas became everything);
  an exact row found by `_` markers linked its raw query, which a link reads
  literally; the close rows arriving scrolled the page back to its active
  row; ⌃⌘B then A on the page bookmarked the hidden entry; a scan landing
  between a result followed and its hashchange rewrote the address back.
- 13:05 — fixed test-first: the scopes relisted on the warm; an exact row
  found by markers links its own words; the lists scroll only to another
  active row; on the page the bookmarks offer no add and A warns "nothing
  to bookmark here yet"; the address rewritten only while it is the page's.
  Helium reading "a book's scope opened afresh" added; with the old
  re-answer it failed (the scope's option missing). F11 found meanwhile.
- 13:23 — A46.1, the architecture run over tools/out/arch-files.txt: the
  explorer 124,580 tokens (2 input, 2,270 cache creation, 118,458 cache
  read, 3,850 output), 171 s. Five candidates: the session says where you
  are (Strong); one found passage, exact or close (Strong); the scope kept
  by its word (Worth exploring); a results-page model and the scroll rule
  (Worth exploring); the answer as its own module (Speculative).
- 13:40 — A46.1.1 (the run's #2) grilled, every answer yes: searchEntries
  returns each exact match as a passage (place, literal link, marked runs)
  as close results do; every row followed by its literal link,
  honorMarkers retired; one literal count for the store, ⌃⌘R and the
  replay (selectionLink counted case-sensitively one character at a
  time: a reference to "sister" after "Sister" replayed on "Sister",
  measured); the overlap case pinned, measured on the backup; stored links
  unrepaired (tools/out/a46/linkcount.ts: of 3,195 with a highlight none
  sent elsewhere by case); 72 links that check cannot place go on S.
- 14:20 — A46.1.1 Q4 measured, so (b) as agreed: marked queries drawn
  from the backup's self-repeating text (tools/out/a46/overlap.ts, 22,612
  pages) gave 328,922 results whose length-stepped link could not land
  ("_had h" in "had had his", "Yes. Yes. Yes."); recounting the 3,185
  stored links by single steps moves none (tools/out/a46/stepone.ts). A
  link now counts every stretch of its words, overlapping ones too
  (`linkHits`), for the store, ⌃⌘R and the replay alike.
- 13:55 — A46.1.2 (the run's #1 with #3) grilled: the session publishes
  `here`, an entry or the results page; `current` stays the editor's
  entry; masthead, chords, bookmarks, the Go to row and Search's scopes
  read `here`; the page's address rewritten through the session; the
  scope held by its word. ⌃⌘O on a results page (played: it opened on
  today from ⌃⌘A, on the hidden entry in the same tab) opens on what was
  searched in, nothing chosen under Everything, the journal scopes or a
  shelf — (a), asked without mocks.
- 14:55 — A46.1.2 built: `Here` in nav.ts; the session's `here`, `onHere`
  (its old already-here callback now `onAlreadyHere`) and `repage`, the
  rewrite rule `repaged` tested in node; the search state's `page` and
  `scopeAt` gone for `scope`, a word (`chosenScope`); masthead, chords,
  bookmarks, the Go to row and Search's scopes read `here`. Played in
  Helium twice: ⌃⌘O on the page under Williams chose Williams with the
  next dropdown waiting, under Everything and from an entry nothing.

14:40 — U96 and U97. The results list's link reads "Open as a page
(⌃⌘A)" (asked, 644147b). U97, asked: ⌃⌘A's page took seconds to
fill. A new tab is a cold start: headless on the whole backup its
rows came 2.1–2.5 s after ⌃⌘A, the same page in the same tab 0.15–0.2 s.
Chosen (a), without mocks (asked): the new tab asks the open tabs
over a BroadcastChannel (`answerHandoff.ts`); the tab whose answer
is for that query and scope, its close matches settled, hands over
its list and scopes; the new tab draws them while it loads and
answers for itself once it can; an answer later than 250 ms is
dropped. After: rows drawn at 0.18 s in the new tab, its said line
the searched scope's (the first build said "Everything", the scopes
not yet listed; the scopes now travel with the answer).

14:50 — A46.1's last two, asked: #4 built (the scroll rule in the list
model, a results-page model); #5's small part built (leaving an entry
clears the search through the acts), its split not built now and on
no list. Asked: a candidate set aside goes on no list unless asked
for; a later run decides whether it has grown Strong (docs/REVIEWS.md
changed to say so). The review waits for both, then runs once over
17b8b20..HEAD.

15:05 — #4 built: `activeReveal()` in the list model holds the last row
revealed, both components ask it (`scrollFor`/`scrolledTo` gone from
pickKeys); `resultsPageModel.ts` splits the rows (derived on the rows
alone, so a walk does not rebuild them) and gives the page's lines.
#5's small part: the acts' `left()` clears query, rows, answer, close,
a waiting scan and a handed answer; main.ts calls it. Verify green, the
corner unchanged.

15:35 — The review, /code-review high 17b8b20..HEAD: 176,691 tokens
(the run's last message), four findings, all fixed test-first. R1: an
unmarked hit's nth counted by the scan's stride, the replay by every
stretch ("that that" in "that that that that" landed on the wrong
one; 9 of 1,414 over the backup): nth now by every stretch, walked
once along a row with a hit (a rare word's search 85 ms as before;
walking every row took 161). R2: a snippet drew overlapping marks'
letters twice: a mark takes up where the last ended. R3: a handed
scope list loses a shelf's books in its copy: it stands in only while
the store is unread. R4: the tab's own answer replaced the handed
one, the walked row and close matches lost: the handed answer stands
until the query or the scope moves.
