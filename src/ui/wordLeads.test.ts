import { describe, it, expect } from "vitest";
import { fold, leadsAWord, everyWordLeads, markedRuns } from "./wordLeads.ts";

describe("a word led by what is typed", () => {
  it("is led at its start, case and accents aside", () => {
    expect(fold("Cligés")).toBe("cliges");
    expect(leadsAWord("Édouard Manet", "ed", "counted")).toBe(true);
    expect(leadsAWord("Édouard Manet", "MAN", "counted")).toBe(true);
    expect(leadsAWord("Édouard Manet", "dou", "counted")).toBe(false);
  });
  it("in a name passes over a small word inside it, of, the, at and the like, but not one the name begins with; counted, every word is", () => {
    expect(leadsAWord("Hildegard of Bingen", "o", "passed over inside a name")).toBe(false);
    expect(leadsAWord("The Fight at Finnsburh", "t", "passed over inside a name")).toBe(true);
    expect(leadsAWord("The Fight at Finnsburh", "a", "passed over inside a name")).toBe(false);
    expect(leadsAWord("Hildegard of Bingen", "o", "counted")).toBe(true);
  });
  it("by every word typed: each leads some word of the text, in any order; nothing typed leads nothing", () => {
    expect(everyWordLeads("dal  REM")?.("Remembrance of the Daleks")).toBe(true);
    expect(everyWordLeads("genesis of the daleks")?.("Genesis of the Daleks")).toBe(true);
    expect(everyWordLeads("dal alek")?.("Remembrance of the Daleks")).toBe(false);
    expect(everyWordLeads(" , ")).toBeNull();
  });
});

describe("the marked runs of a text", () => {
  it("mark each word's typed lead, the longest typed word that leads it; a decomposed accent stays with its letter", () => {
    expect(markedRuns("Remembrance of the Daleks", "dal rem")).toEqual([
      { text: "Rem", mark: true }, { text: "embrance of the ", mark: false }, { text: "Dal", mark: true }, { text: "eks", mark: false },
    ]);
    expect(markedRuns("Daleks", "d dal")).toEqual([{ text: "Dal", mark: true }, { text: "eks", mark: false }]);
    expect(markedRuns("Cligés", "clige")).toEqual([{ text: "Cligé", mark: true }, { text: "s", mark: false }]);
    expect(markedRuns("Clige\u0301s", "cliges")).toEqual([{ text: "Clige\u0301s", mark: true }]);
    expect(markedRuns("Clige\u0301s", "clige")).toEqual([{ text: "Clige\u0301", mark: true }, { text: "s", mark: false }]);
    expect(markedRuns("Clige\u0301s", "clig")).toEqual([{ text: "Clig", mark: true }, { text: "e\u0301s", mark: false }]);
    expect(markedRuns("Survival", "dal")).toEqual([{ text: "Survival", mark: false }]);
  });
  const texts = [
    "Remembrance of the Daleks", "Cligés", "Clige\u0301s", "ΟΔΥΣΣΕΥΣ", "Ὀδύσσεια", "한국어", "İstanbul", "Straße", "Æneid",
    "'Tis Pity She's a Whore", "L'Allegro", "Ⅻ Nights", "ﬁne Days", "Book 2.204", "a \u0301b", "Ἀριστοτέλης",
  ];
  const folds = (s: string): string[] => [fold(s), [...s].map(fold).join("")];
  const leads = (text: string): string[] => fold(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).flatMap((w) => [...w].map((_, n) => w.slice(0, n + 1)));
  it("mark every text a typed word leads, each mark folding to what led it", () => {
    for (const text of texts) {
      for (const typed of leads(text)) {
        expect(everyWordLeads(typed)?.(text), text + " ← " + typed).toBe(true);
        const marks = markedRuns(text, typed).filter((r) => r.mark);
        expect(marks.length, text + " ← " + typed).toBeGreaterThan(0);
        for (const m of marks) expect(folds(m.text).some((f) => f.startsWith(typed)), text + " ← " + typed + ": " + m.text).toBe(true);
      }
    }
  });
});
