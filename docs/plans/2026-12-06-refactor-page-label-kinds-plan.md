# A page label's kind decided once (A42.2.1)

The batch's architecture run (A42.2) found a page label's kind — page,
Stephanus number, section number — re-read from its text at ten places;
two of the A42 review's findings came from it, and S36 touched seven
source modules for one new kind. Grilled over two rounds; built.

## Decisions

1. One module, `src/model/pageLabels.ts`, owns the three kinds and
   replaces `stephanus.ts` and `sectionNumbers.ts`; in `model/`, since the
   schema draws a label's kind (asked).
2. `pages()` tells each label's kind; a run carries it across the
   reference seam; no node attribute (asked).
3. A run is one kind by construction, one ending on another kind ending at
   its start; the store's `oneKind` goes (asked).
4. Go to asks once which kind an entry goes by alone (asked).
5. No behaviour change: every assertion and the approved Helium run read
   the same (asked).
6. One table row per kind, its order the precedence (asked). The two asks
   stay per-kind functions beside the table: their answers differ in
   shape.
7. `elideRange` moves to `src/model/elision.ts`: the page row names its
   run with it, and the model imports nothing from the store.
8. Glossary: **Page label** (asked).

## Record
- 17:44 Started.
- 17:50 Built test-first: `pageLabels.ts` and `elision.ts`, their tests
  moved and the run rule added; `pages()`, the schema, Go to and both
  reference modules moved onto them; `stephanus.ts`, `sectionNumbers.ts`,
  `oneKind`, both `labelKind`s and the store's `pageLabel` gone. Verify
  green; the whole Helium verdict replayed and read as approved.
- 17:52 `kindOf` renamed `pageLabelKind`: the schema and numbering each
  hold a `kindOf` of their own. Verify green again; Helium replayed, as
  approved.
- 18:46 Accepted.
- 18:48 The run's other candidates (asked): 2 kept on W; the rest of 3 (one
  module saying how an entry is numbered) and 4 (one walk per label kind
  in the Helium steps) not built now.
