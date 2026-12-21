# U64 + B2 — The help rewritten from the code

Asked: a better-organised help; then, the help having drifted from the
code, "do it once from the help and once from the code and compare".

## Decisions

- The from-code version was written by an agent over a copy of the code
  without the help, its test or the plans; the merged text takes it as its
  base (asked: "put the merged draft in, with the five tests").
- The key table is grouped by purpose, its words and order from `CHORDS`.
- Directives, blocks and ⟨ ⟩ marks each have one table.
- `helpLockstep.test.ts` holds the help to the code on blocks, card
  colours, directives, ⟨ ⟩ marks and seven labels and alerts it quotes. It
  does not check a sentence about behaviour.

## Record
- 16:47 — help.html, chords.ts (order and 16 descriptions) and the tests in
  place. 11,142 words to 3,425. `current/` imported whole into memory by
  `tools/importCorpus.ts`: 22,612 entries, 0 failed.
- Drift found: no `::: dual-language`; sub-entries said to go by name
  alone; a tagged entry's link said to go at the day's end, where it goes at
  the cursor; the Go to row's authors left out; the unused pictures
  button's old words; no word that ⌃⌘R and ⌃⌘G need HTML mode.
- 16:51 — "Help" as the panel's title, an h1 above the sections (asked).
- 16:58 — Asked: opening the help moves the keys to it. The panel holds
  focus as the bookmarks panel does; the arrows, Space and End scroll it,
  and at its end do not scroll the entry; Escape and ⌃⌘H put the cursor back
  in the entry. The Helium step read `scrolled: false` before, `true` after.
- 17:03 — Asked: the help opens at its top every time; the browser had kept
  its scroll. The Helium step read `atTop: false` before, `true` after.
- 17:11 — Asked: a contents at the top, a link to each h2. One line of
  buttons under the title, made from the headings (`helpLinks.ts`), since
  the hash is the entry's; a click brings the heading to the panel's top and
  leaves the keys in the panel. No mock wanted for a change this simple.
- 17:23 — Asked: a back to top at each section's end. Clicking the last one
  found the panel's foot 61 px under the window while an alert stood, its
  height counted from the masthead and its top from the alert area; both now
  count the alert area. Bookmarks, shortcuts and backups have the old rule.
- 17:42 — S38 (asked: yes): bookmarks, shortcuts and backups count the alert
  area in their height as the help does; the backups panel takes the keys on
  opening, and Escape puts the cursor back in the entry. The Helium step read
  `onScreen: false` for the three before, `true` after.
