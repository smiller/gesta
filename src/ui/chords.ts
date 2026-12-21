import type { Here } from "../store/nav.ts";
export type ChordAct =
  | "previous" | "next" | "round" | "title" | "search" | "lines" | "gotoToolbar" | "today" | "create"
  | "bookmarks" | "wordCount" | "shortcuts" | "reference" | "entryLink" | "view" | "replace" | "help" | "resultsPage";
/* `act` "editor": swallowed by the page and acted on by nothing here */
/* `entryless`: it acts on the results page, where no entry is in front of you */
export interface Chord { key: string; label: string; help: string; act: ChordAct | "editor"; inReader: boolean; entryless: boolean }

const ENTRYLESS = new Set<Chord["act"]>(["round", "title", "search", "today", "bookmarks", "help", "resultsPage", "editor"]);
const chord = (key: string, act: Chord["act"], help: string, inReader = true): Chord => ({ key, label: "⌃⌘" + (key === "enter" ? "Enter" : key.toUpperCase()), help, act, inReader, entryless: ENTRYLESS.has(act) });
/* ⌃⌘N is "new": a tagged entry, a sub-entry, a book; ⌃⌘L toggles the Line
   numbering row — L for lines, every masthead row having a chord here
   since Tab indents in the text; ⌃⌘R is the reference, so replace is ⌃⌘E,
   for exchange; the menus share ⌃⌘J with the Go to row, B being
   bookmarks; ⌃⌘A, all the results, P being Helium's own new tab. Each chord here is one Helium lets through
   (pin: walk › ⌃⌘. from 3pr1 over an index of 3pr1, 3m1, 3pr2)
   (pin: markdown mode › ⌃⌘W in HTML mode)
   (pin: launch, menus, the corner, links › ⌃⌘Enter inside a link) */
export const CHORDS: readonly Chord[] = [
  chord(",", "previous", "go to the previous entry"),
  chord(".", "next", "go to the next entry"),
  chord("j", "round", "go to entry — the bookshelf menu; again, the commonplace menu; a third time, the masthead’s “Go to” row, in its Title box on an author of many titles"),
  chord("o", "title", "go to a title — open the masthead’s “Go to” row with the cursor in its Title box on an author of many titles, elsewhere in its first dropdown"),
  chord("k", "search", "search — open the masthead’s “Search” row; again, widen it (the journal or a commonplace to Journal and Commonplaces, then Everything); on Everything, close it"),
  chord("a", "resultsPage", "search results as a page — open what the masthead’s “Search” row has found as a page of its own, in a new tab"),
  chord("l", "lines", "line numbering — open the masthead’s “Line numbering” row (on an entry with verse)"),
  chord("i", "editor", "add ⟨line⟩ so the line counts as a numbered line and not a stage direction"),
  chord("g", "gotoToolbar", "go to a line, a page number, or a passage (on an entry with a gutter)"),
  chord("t", "today", "go to today’s entry"),
  chord("n", "create", "new — a tagged entry for the day, a sub-entry of the commonplace, a book under the author", false),
  chord("b", "bookmarks", "bookmarks — open a panel with links to the entries you have bookmarked", false),
  chord("w", "wordCount", "word count — of the selection, or the whole entry"),
  chord("s", "shortcuts", "insert a custom shortcut", false),
  chord("r", "reference", "copy a reference to the selected passage"),
  chord("c", "entryLink", "copy a link to this entry"),
  chord("enter", "editor", "follow the link your cursor is on"),
  chord("m", "view", "switch between HTML mode and markdown mode"),
  chord("e", "replace", "find and replace in this entry’s markdown", false),
  chord("h", "help", "help — open this panel", false),
];
const BY_KEY = new Map(CHORDS.map((c) => [c.key, c]));
/* a letter is matched in either case: Caps Lock leaves the chord a chord
   (pin: alerts and surfaces › ⌃⌘K with Caps Lock) */
export function chordAct(key: string, reader: boolean, here: Here["kind"] = "entry"): Chord["act"] | null {
  const c = BY_KEY.get(key.toLowerCase());
  if (!c || (here === "results" && !c.entryless)) return null;
  return reader && !c.inReader ? null : c.act;
}
