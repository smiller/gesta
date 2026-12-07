import { describe, it, expect } from "vitest";
import { titleScope, titlesUnder, titleMatches, titleRuns, noTitle, titleBoxShown, TITLES_ON_A_SCREEN, type TitleRow } from "./titleBoxModel.ts";
import { gotoLevels, gotoPick, type Level } from "./gotoRowModel.ts";
import { journalOf } from "../store/headings.ts";

const story = (doctor: string, name: string, title: string): [string, string] => ["bookshelf/Doctor Who/" + doctor + "/" + name, "# " + title + "\n\ntext"];
const stories: [string, string][] = [
  story("First Doctor", "1-2 The Daleks", "The Daleks"),
  story("First Doctor", "2-2 The Dalek Invasion of Earth", "The Dalek Invasion of Earth"),
  story("Fourth Doctor", "12-4 Genesis of the Daleks", "Genesis of the Daleks"),
  story("Seventh Doctor", "25-1 Remembrance of the Daleks", "Remembrance of the Daleks"),
  story("Seventh Doctor", "25-3 Silver Nemesis", "Silver Nemesis"),
  story("Seventh Doctor", "26-4 Survival", "Survival"),
  story("Ninth Doctor", "27-6 Dalek", "Dalek"),
  story("Eleventh Doctor", "33-11 Nightmare in Silver", "Nightmare in Silver"),
  ...Array.from({ length: 12 }, (_, i) => story("Eleventh Doctor", "34-" + (i + 1) + " Story " + (i + 1), "Story " + (i + 1))),
];
const doctors = ["First Doctor", "Fourth Doctor", "Seventh Doctor", "Ninth Doctor", "Eleventh Doctor"];
const linked = (parent: string, names: string[]): string => names.map((n) => "- [" + n + "](#" + encodeURI("bookshelf/" + parent + "/" + n).replace(/,/g, "%2C") + ")").join("\n");
const cache: Record<string, string> = {
  "bookshelf/Doctor Who": "# Doctor Who\n\n" + linked("Doctor Who", doctors),
  ...Object.fromEntries(doctors.map((d) => ["bookshelf/Doctor Who/" + d, "# " + d + "\n\n" + linked("Doctor Who/" + d, stories.filter(([k]) => k.includes("/" + d + "/")).map(([k]) => k.split("/").pop()!))])),
  ...Object.fromEntries(stories),
  "bookshelf/Horace": "# Horace\n\n- [Odes](#bookshelf/Horace/Odes)", "bookshelf/Horace/Odes": "# Odes",
  "commonplace/Books": "[Essay](#commonplace/Books/Essay)", "commonplace/Books/Essay": "# The essay",
};
const w = { keys: Object.keys(cache), cache, journal: journalOf(cache), today: "2026-09-07" };
const titles = (rows: TitleRow[]) => rows.map((r) => r.title);

describe("the Title box's scope", () => {
  it("stands on the bookshelf where the author holds more titles than a screenful: the author's page searches the whole author", () => {
    expect(Object.keys(cache).filter((k) => k.startsWith("bookshelf/Doctor Who/")).length).toBeGreaterThan(TITLES_ON_A_SCREEN);
    expect(titleScope(w, gotoLevels(w, "bookshelf", "Doctor Who"))).toEqual({ ns: "bookshelf", path: "Doctor Who", label: "Doctor Who" });
  });
  it("is none for an author of a screenful or fewer, a commonplace and the journal", () => {
    expect(titleScope(w, gotoLevels(w, "bookshelf", "Horace"))).toBeNull();
    expect(titleScope(w, gotoLevels(w, "commonplace", "Books"))).toBeNull();
    expect(titleScope(w, gotoLevels(w, "2026-09-07", null))).toBeNull();
  });
  it("narrows to the deepest page the dropdowns stand on: a book page opens narrowed, a book picked narrows, the author's count still decides", () => {
    expect(titleScope(w, gotoLevels(w, "bookshelf", "Doctor Who/Seventh Doctor"))).toEqual({ ns: "bookshelf", path: "Doctor Who/Seventh Doctor", label: "Seventh Doctor" });
    expect(titleScope(w, gotoLevels(w, "bookshelf", "Doctor Who/Seventh Doctor/25-3 Silver Nemesis"))?.path).toBe("Doctor Who/Seventh Doctor");
    const L = gotoLevels(w, "bookshelf", "Doctor Who");
    const picked = gotoPick(w, { date: "bookshelf", tag: "Doctor Who" }, L, { level: 1, value: "Seventh Doctor" }) as { levels: Level[] };
    expect(titleScope(w, picked.levels)?.label).toBe("Seventh Doctor");
  });
  it("follows a changed Destination: to an author of many titles, or to none", () => {
    const L = gotoLevels(w, "bookshelf", "Horace");
    const to = gotoPick(w, { date: "bookshelf", tag: "Horace" }, L, { level: 0, value: "Doctor Who", ns: "bookshelf" }) as { levels: Level[] };
    expect(titleScope(w, to.levels)?.path).toBe("Doctor Who");
    const back = gotoPick(w, { date: "bookshelf", tag: "Horace" }, to.levels, { level: 0, value: "", ns: undefined }) as { levels: Level[] };
    expect(titleScope(w, back.levels)).toBeNull();
  });
});
describe("the titles under a scope", () => {
  it("every entry at any depth, in reading order, its title the heading, where it stands the titles between", () => {
    const all = titlesUnder(w, { ns: "bookshelf", path: "Doctor Who" });
    expect(all.slice(0, 4)).toEqual([
      { key: "bookshelf/Doctor Who/First Doctor", title: "First Doctor", where: "" },
      { key: "bookshelf/Doctor Who/First Doctor/1-2 The Daleks", title: "The Daleks", where: "First Doctor" },
      { key: "bookshelf/Doctor Who/First Doctor/2-2 The Dalek Invasion of Earth", title: "The Dalek Invasion of Earth", where: "First Doctor" },
      { key: "bookshelf/Doctor Who/Fourth Doctor", title: "Fourth Doctor", where: "" },
    ]);
    expect(all.length).toBe(stories.length + doctors.length);
    expect(titles(titlesUnder(w, { ns: "bookshelf", path: "Doctor Who/Seventh Doctor" }))).toEqual(["Remembrance of the Daleks", "Silver Nemesis", "Survival"]);
  });
});
describe("titleMatches", () => {
  const all = titlesUnder(w, { ns: "bookshelf", path: "Doctor Who" });
  it("every word typed starts a word of the title, accents and case aside; those whose first word matches lead, the rest in reading order; every match is listed", () => {
    expect(titles(titleMatches(all, "sil"))).toEqual(["Silver Nemesis", "Nightmare in Silver"]);
    expect(titles(titleMatches(all, "dalek"))).toEqual(["Dalek", "The Daleks", "The Dalek Invasion of Earth", "Genesis of the Daleks", "Remembrance of the Daleks"]);
    expect(titles(titleMatches(all, "  GÉNESIS  of the ")).length).toBe(1);
    expect(titles(titleMatches(all, "story"))).toHaveLength(12);
    expect(titleMatches(all, "alek")).toEqual([]);
    expect(titleMatches(all, " ")).toEqual([]);
  });
});
describe("a match as shown", () => {
  it("each word's typed lead is marked, the longest typed word that leads it; a decomposed accent stays with its letter", () => {
    expect(titleRuns("Remembrance of the Daleks", "dal rem")).toEqual([
      { text: "Rem", mark: true }, { text: "embrance of the ", mark: false }, { text: "Dal", mark: true }, { text: "eks", mark: false },
    ]);
    expect(titleRuns("Cligés", "clige")).toEqual([{ text: "Cligé", mark: true }, { text: "s", mark: false }]);
    expect(titleRuns("Clige\u0301s", "cliges")).toEqual([{ text: "Clige\u0301s", mark: true }]);
    expect(titleRuns("Clige\u0301s", "clige")).toEqual([{ text: "Clige\u0301", mark: true }, { text: "s", mark: false }]);
    expect(titleRuns("Clige\u0301s", "clig")).toEqual([{ text: "Clig", mark: true }, { text: "e\u0301s", mark: false }]);
  });
  it("an answer with no title says so, naming the scope and what was typed; nothing typed says nothing", () => {
    expect(noTitle({ label: "Doctor Who", query: " zzq ", rows: [], active: -1 })).toBe("No title under Doctor Who matches “zzq”.");
    expect(noTitle({ label: "Doctor Who", query: "", rows: [], active: -1 })).toBe("");
  });
  it("is published with its first twenty titles only, the count of all of them beside", () => {
    const rows = Array.from({ length: 25 }, (_, i) => ({ key: "bookshelf/A/" + i, title: "T " + i, where: "" }));
    expect(titleBoxShown({ label: "A", query: "t", rows, active: 2 })).toEqual({ under: "A", query: "t", rows: 25, titles: rows.slice(0, 20).map((r) => r.title), active: 2, none: "" });
    expect(titleBoxShown({ label: "A", query: "zz", rows: [], active: -1 })).toMatchObject({ rows: 0, titles: [], none: "No title under A matches “zz”." });
    expect(titleBoxShown(null)).toBeNull();
  });
});
