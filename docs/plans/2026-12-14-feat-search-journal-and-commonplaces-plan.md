# U81 — Search: Journal and Commonplaces

Asked: a scope for everything but the bookshelf ("Everything" also searches other people's
books on the bookshelf).

## Decisions

- Named "Journal and Commonplaces", under Everything (asked).
- "All Commonplaces" becomes "Commonplaces" (asked: "It's already Commonplaces (plural), we
  don't need the 'All'").
- ⌃⌘K from the journal or a commonplace widens to Journal and Commonplaces before Everything
  (asked); from Journal, Commonplaces or a single commonplace by the scope as it stands; a
  bookshelf scope goes straight to Everything.

## Record

- 15:32 — Built test-first: the scope and its filter (src/store/search.ts, the filter now a
  table by kind to hold Code Health 10), its row, `widened` (src/ui/searchModel.ts), ⌃⌘K
  (src/ui/searchActs.ts), the help and the chord's words; the Helium search step presses
  through each scope. Corner verdict approved after reading its diff (search, footnote
  marks: the new rows and presses only). Counted with the app's search over the backup,
  "elephant": Everything 422, Journal and Commonplaces 86, Journal 76, Commonplaces 10,
  Allison Mondel Transcripts 9 (tools/out/u81/count.ts).
