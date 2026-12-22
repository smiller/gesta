# Gesta

[![CodeScene Average Code Health](https://codescene.io/projects/87675/status-badges/average-code-health)](https://codescene.io/projects/87675)
[![CodeScene Hotspot Code Health](https://codescene.io/projects/87675/status-badges/hotspot-code-health)](https://codescene.io/projects/87675)

A journal and a bookshelf in one page. You write a day's entry beside the
books you read, quote a passage with one key, and get a link that goes back to
those exact lines.

The whole app builds to a single `index.html` that opens from `file://`. It has
no server and no account: entries are stored as markdown in your browser, and
backed up to a folder you choose.

Gesta is a personal project, built for one reader on a Mac, and an experiment
in how far a program can be built with Claude Code. The code is here; the
journal and the books are not.

## What it does

- **Journal, commonplaces, bookshelf.** An entry belongs to a day, to a named
  commonplace, or to an author and a book. Each has an address, such as
  `#2026-01-05` or `#bookshelf/Milton, John/Paradise Lost/Book 1`, and links
  follow when an entry is renamed or moved.
- **Two views of the same text.** HTML mode shows an entry as it reads,
  markdown mode shows it as it is stored. You can write in either.
- **Text set as an edition sets it.** Numbered verse, stanzas, prose or verse
  beside its translation, speakers and stage directions, margin notes, and
  the page, section and Stephanus numbers that scholars cite by.
- **References.** Select a passage and press ⌃⌘R to copy a link named by its
  place in the work, with the passage quoted under it. How a work is cited can
  be set for each author or book.
- **Finding things.** Search covers everything, a shelf, an author or one book.
  After the exact matches come close ones: old spellings, different
  punctuation, a few words left out. ⌃⌘G goes to a line, stanza, verse, page or
  section.
- **Backups.** Once you pick a folder, Gesta keeps a current copy of every
  entry there as a `.md` file, with dated archives of what changed.
- **A read-only reader** for a tablet, which opens a backup in Safari.

A verse block in markdown:

```markdown
::: verse 254
The mind is its own place, and in itself
Can make a Heaven of Hell, a Hell of Heaven.
:::
```

Copied with ⌃⌘R, those lines become a link reading *Milton, Paradise Lost,
1.254-55*, with the two lines quoted beneath it.

The full guide is the app's own help, under ⌃⌘H, and
[here as a page](docs/help.md).

## Running it

You need Node; Gesta is developed on version 24.

```sh
npm install
npm run build
open dist/index.html
```

Gesta is used and tested in [Helium](https://helium.computer), a Chromium
browser, on macOS. Automatic backups, import and export need a browser that
lets a page open a folder, as Chromium ones do. The shortcuts are Mac ones,
Control and Command together.

Your entries live in that browser's storage and nowhere else until you set up
backups, so do that first: “backups” at the top of the page.

`npm run dev` serves the app with live reload. It has its own storage, apart
from the built page's.

### The reader

`npm run build:reader` makes `dist-reader/index.html`. It is published at
<https://smiller.github.io/gesta/>, by hand, so it can be behind `main`. The
page holds no entries. It opens a `reader/gesta.zip` that Gesta's backups
write, and keeps it on the device.

## Working on it

| Command | What it does |
| --- | --- |
| `npm test` | the Vitest suite |
| `npm run check` | the type checks |
| `npm run test:helium` | plays the app in headless Helium and compares the run with the approved one |
| `npm run test:health` | scores each changed file with CodeScene; none may drop, and new ones must score 10 |
| `npm run corpus -- <folder>` | reads every `.md` file in a backup and checks that saving it loses nothing |
| `npm run verify` | everything that has to pass before a commit |

`npm test`, `npm run check` and the builds work in a fresh clone. The rest of
`verify` also needs Helium in `/Applications` and the CodeScene command-line
tool, signed in. To run `verify` before every commit, turn on the hooks once:

```sh
git config core.hooksPath hooks
```

### Where things are

| Path | What is there |
| --- | --- |
| `src/model/` | the document: markdown read into it and written back, with no DOM |
| `src/editor/` | the editor, on [ProseMirror](https://prosemirror.net): both views, line numbers, references, paste and copy |
| `src/store/` | storage, addresses, search, links, import and backups |
| `src/ui/` | the interface, in [Svelte 5](https://svelte.dev) |
| `src/session.ts`, `src/main.ts` | the editor joined to the store, and the wiring |
| `tools/` | the checkers and the Helium tests |
| `one-offs/` | scripts that each prepared a text for the bookshelf, or made one change |

- [`docs/LAYOUT.md`](docs/LAYOUT.md) says what every module is for.
- [`GLOSSARY.md`](GLOSSARY.md) defines the words the code, tests and help use.
- [`docs/alerts.md`](docs/alerts.md) lists every message the app can show.
- [`docs/plans/`](docs/plans/) records each piece of work: what was asked,
  decided and measured.
- [`CLAUDE.md`](CLAUDE.md) holds the rules for changing the code, which is
  written with Claude Code.

Gesta replaces [writer](https://github.com/smiller/writer), an earlier version
that is no longer maintained.
