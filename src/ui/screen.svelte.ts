import type { MastheadModel, MenuRow } from "./mastheadModel.ts";
import type { Opened } from "./menuModel.ts";
import type { ScopeOption } from "./searchModel.ts";
import type { Level } from "./gotoRowModel.ts";
import type { TitleBox } from "./titleBoxModel.ts";
import { noList, type ResultsList } from "./resultsListModel.ts";
import type { AskKind } from "../editor/goto.ts";
import type { BookmarkRow } from "./bookmarksModel.ts";
import type { Shortcut } from "../store/shortcuts.ts";
import type { Result } from "../store/search.ts";
import type { Here } from "../store/nav.ts";
import { todayKey } from "../store/keys.ts";
import type { Trouble } from "../model/alertText.ts";

/* the Search row: open, the query as typed, the scope options with the
   picked one, and the rows the last scan produced — a row carries its
   label, so the component only draws */
/* followed by its result's link, though more is typed since (pin: alerts
   and surfaces › a result clicked after more typing) */
export interface SearchRow { result: Result; where: string; close: boolean }
export type CloseState = "unasked" | "pending" | "answered";
export interface SearchState {
  open: boolean;
  query: string;
  options: ScopeOption[];
  /* the scope chosen, by the word the results page's address names it with */
  scope: string;
  list: ResultsList<SearchRow>;
  /* the query, trimmed, that the rows or the explanatory line answer; null
     while a scan, the load or the index is still to answer it */
  answered: string | null;
  /* whether the answered query's close matches are asked for, still to come or in */
  close: CloseState;
}

export interface Screen {
  masthead: MastheadModel;
  /* THE ONE SLOT the menus and panels share: every opener sets it, so
     opening one closes the others by construction (pin: launch, menus, the
     corner, links › the bookshelf menu, displacing it). The in-flow rows
     compete for no spot and are not in it. */
  opened: Opened | null;
  menuRows: MenuRow[];
  /* an empty menu's one explanatory line, "" for none */
  menuEmpty: string;
  /* the open menu's selected item, -1 with none open */
  menu: { sel: number };
  /* what is in front of a reader, for drawing */
  here: Here;
  search: SearchState;
  /* the Go to row: open, and its run of selects; the body is EMPTY when
     closed, so a dismissed control is a dead mechanism */
  goto: { open: boolean; levels: Level[]; title: TitleBox | null };
  bookmarks: { rows: BookmarkRow[]; foot: { full: true } | { full: false; name: string } | null; editing: string; draft: string; buf: string; unreadable: boolean; opening: number };
  shortcuts: { query: string; rows: Shortcut[]; active: number; empty: string; editing: boolean; draft: string; dirty: boolean };
  /* `unused` the pictures no entry names; `overHalf` that count where it is more than half of them */
  backups: { canPick: boolean; configured: boolean; trouble: Trouble; folder: string | null; warm: "ok" | "loading" | "failed"; unused: { key: string; name: string; src: string | null }[]; overHalf: number };
  gotoToolbar: { open: boolean; kind: AskKind; line: string; page: string; stanza: string; lineLabel: string; pageLabel: string };
  /* ⌃⌘E's toolbar: `count` the line after Find, `any` whether there is a match to replace */
  replace: { open: boolean; find: string; with: string; count: string; any: boolean };
  copy: { show: boolean; top: number; right: number; minWidth: number; title: string; label: string };
  formatToolbar: { show: boolean; left: number; top: number; incode: boolean; on: Record<string, boolean>; canTag: boolean; canRefAll: boolean; tagTitle: string };
  /* the open entry draws a gutter: the Line numbering row shows; and
     whether the row stands open (⌃⌘L, the summary) */
  gutter: boolean;
  linesOpen: boolean;
  /* markdown mode is on: the mode pill shows */
  markdownMode: boolean;
  interval: number;
  /* which bundle the read-only page holds */
  held: string;
}
export const EMPTY_MASTHEAD: MastheadModel = { crumbs: [], leaf: null, title: "", tags: [], showToday: false, buttons: { create: "", createTitle: "", tagTitle: "", canCreate: false, canEdit: false, renameTitle: "", deleteTitle: "" } };
export function screenState(interval: number): Screen {
  const screen = $state<Screen>({
    masthead: EMPTY_MASTHEAD, opened: null, menuRows: [], menuEmpty: "", menu: { sel: -1 },
    here: { kind: "entry", date: todayKey(), tag: null },
    search: { open: false, query: "", options: [], scope: "everything", list: noList, answered: null, close: "unasked" },
    goto: { open: false, levels: [], title: null },
    formatToolbar: { show: false, left: 0, top: 0, incode: false, on: {}, canTag: false, canRefAll: false, tagTitle: "" },
    copy: { show: false, top: 0, right: 0, minWidth: 0, title: "", label: "copy" },
    gotoToolbar: { open: false, kind: "none", line: "", page: "", stanza: "", lineLabel: "Line", pageLabel: "Page" },
    replace: { open: false, find: "", with: "", count: "", any: false },
    bookmarks: { rows: [], foot: null, editing: "", draft: "", buf: "", unreadable: false, opening: 0 },
    shortcuts: { query: "", rows: [], active: 0, empty: "", editing: false, draft: "", dirty: false },
    backups: { canPick: true, configured: false, trouble: "none", folder: null, warm: "loading", unused: [], overHalf: 0 },
    gutter: false, linesOpen: false, markdownMode: false, interval, held: "",
  });
  return screen;
}
