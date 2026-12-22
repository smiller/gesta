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
  chord(",", "previous", "the previous day; on a sub-entry or a book, the one before it"),
  chord(".", "next", "the next"),
  chord("t", "today", "today’s entry"),
  chord("j", "round", "the bookshelf menu; again, the commonplace menu; again, the Go to row; again, close"),
  chord("o", "title", "the Go to row, in its Title box where there is one"),
  chord("b", "bookmarks", "bookmarks", false),
  chord("g", "gotoToolbar", "a line, page, paragraph, verse, stanza, passage or section in this entry"),
  chord("enter", "editor", "follow the link your cursor is on"),
  chord("k", "search", "search; again, widen it; on Everything, close"),
  chord("a", "resultsPage", "the search results as a page, in a new tab"),
  chord("n", "create", "a new tagged entry, sub-entry or book, linked at your cursor", false),
  chord("s", "shortcuts", "insert a shortcut", false),
  chord("i", "editor", "count an italic or bold line of verse as a line, or stop counting it"),
  chord("m", "view", "switch between HTML mode and markdown mode"),
  chord("e", "replace", "find and replace in this entry", false),
  chord("r", "reference", "copy a reference to the selected passage"),
  chord("c", "entryLink", "copy a link to this entry"),
  chord("w", "wordCount", "count the words selected, or the whole entry"),
  chord("l", "lines", "how often line numbers show"),
  chord("h", "help", "this help", false),
];
const BY_KEY = new Map(CHORDS.map((c) => [c.key, c]));
const takenOn = (c: Chord, here: Here["kind"]): boolean => here !== "results" || c.entryless;
/* a letter is matched in either case: Caps Lock leaves the chord a chord
   (pin: alerts and surfaces › ⌃⌘K with Caps Lock) */
export function chordAct(key: string, reader: boolean, here: Here["kind"] = "entry"): Chord["act"] | null {
  const c = BY_KEY.get(key.toLowerCase());
  if (!c || !takenOn(c, here)) return null;
  return reader && !c.inReader ? null : c.act;
}
