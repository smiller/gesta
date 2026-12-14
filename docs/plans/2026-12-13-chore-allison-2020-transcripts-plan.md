# U79 — Transcripts of the 2020–2023 Allison Mondel sessions

Asked: transcripts of the earlier sessions (iCloud `Allison-Mondel/2020-to-2023`) from the
recordings, like the Allison Mondel Transcripts of 2025.

## Plan

- One recording per session (an audio file where there is one, else Zoom's `_Recording.mp4`):
  `tools/out/allison2/picks.json`, 71 sessions, 2020-11-02 to 2023-03-16.
- Whisper large-v3-turbo (mlx, on this Mac), word times; voices told apart on this Mac
  (SpeechBrain ECAPA), named Sean and Allison against voiceprints shared by all sessions.
- Each transcript appended to its journal day under `## Allison Mondel: Transcript`, with
  previous/next session links running on into 1 July 2025; the commonplace page's list
  gains 2020 to 2023; a bracketed line says it is a machine transcript.

## Record

- 21:39 — U79 added. Files iCloud-only; `brctl download` started.
- 21:53 — Pilot (2020-11-02, 11 min): turbo 69 s with context carried, large-v3 97 s.
- 22:00 — A prompt plus carried context looped ("Sean and I'm ready." for minutes); without
  the prompt, carried context looped on a sung "Ma." Settled: no prompt, no carried context;
  a segment repeating the one before it is dropped.
- 22:10 — Voices by 1.5 s windows every 0.25 s, each chunk judged on its own sound; sung
  syllables ("Ma") left out. Against sherpa-onnx (pyannote segmentation 3.0 + TitaNet) on
  2021-05-10: 93.7% of words agree. Short praise during singing ("Good.") is where they
  waver.
- 2026-12-14 08:00 — Three iCloud audio files are zeros throughout (2.1.21, 2.22.21, 6.7.21;
  the 6.7.21 .mov 729 of 867 MiB zeros); clean copies taken from Dropbox `Sean Miller` and
  `Sean Miller (2)/6.7.21`. Five sessions' voices split short words from long speech
  (fit 0.08–0.34, Sean 12–17% of speech): relabelled from the voiceprints of the six
  nearest well-named sessions (prints.py, `--seed`), Sean then 45–54%.
- 14:34 — Built ~/Desktop/gesta-imports/gesta-allison-2020-2023: 71 days (67 appended,
  4 new), 1 July 2025's previous link, the commonplace page's 2020–2023 lists; 73 files,
  every one reads back the same through the app's parser, the backup's text kept above
  each new section (verify.ts). 330,052 words of transcript.
- 14:59 — Imported and backed up by the user: the backup matches the folder, 73 of 73
  files identical (cmp).
- 15:08 — U80, asked: every transcript a sub-entry of the commonplace so its search covers
  them; 2025's too (yes); transcript-only days kept as links (yes); headed "# 10 May 2021"
  (yes). move.ts from the backup → ~/Desktop/gesta-imports/gesta-allison-subentries: 89
  sub-entries (previous/next and journal links), 89 days each keeping its text and one
  link, the page's 89 links re-pointed; 179 files, all round-trip; each day plus its
  sub-entry gives back the backup's text less the 89 old session-link lines.
- 15:14 — Imported and backed up by the user: 179 of 179 files identical (cmp). Speaker
  lines left in 8 journal days are the user's own (notes above the session; 26 November
  2025's "Attempt at a tidied-up shorter version", its own section).
