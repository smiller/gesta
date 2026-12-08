export const fold = (s: string): string => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/* a small word inside a name is passed over: "o" is Ovid, not Hildegard
   of Bingen; the name's first word counts whatever it is (pin:
   wordLeads.test › in a name passes over a small word) */
const SMALL = new Set(["a", "an", "and", "at", "by", "for", "in", "of", "on", "the", "to"]);
export type SmallWords = "passed over inside a name" | "counted";
const kept: Record<SmallWords, (folded: string, i: number) => boolean> = {
  "passed over inside a name": (folded, i) => i === 0 || !SMALL.has(folded),
  counted: () => true,
};

/* ends[n - 1] is where a lead of n folded letters ends in the text as
   written, an accent after its letter included: matching and marking read
   one split (pin: wordLeads.test › mark every text a typed word leads) */
interface Word { at: number; folded: string; ends: number[] }
function wordAt(text: string, at: number): Word {
  const ends: number[] = [];
  let i = at;
  for (const c of text) {
    i += c.length;
    const n = fold(c).length;
    if (!n && ends.length) ends[ends.length - 1] = i;
    for (let k = 0; k < n; k++) ends.push(i);
  }
  return { at, folded: fold(text), ends };
}
function words(text: string, small: SmallWords): Word[] {
  const all = [...text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map((m) => wordAt(m[0], m.index)).filter((w) => w.folded);
  return all.filter((w, i) => kept[small](w.folded, i));
}
const typedWords = (query: string): string[] => words(query, "counted").map((w) => w.folded);

export const leadsAWord = (text: string, typed: string, small: SmallWords): boolean =>
  words(text, small).some((w) => w.folded.startsWith(fold(typed)));
export function everyWordLeads(query: string): ((text: string) => boolean) | null {
  const typed = typedWords(query);
  if (!typed.length) return null;
  return (text) => { const ws = words(text, "counted"); return typed.every((t) => ws.some((w) => w.folded.startsWith(t))); };
}

export interface Run { text: string; mark: boolean }
/* the longest typed word that leads a word marks it (pin: wordLeads.test ›
   mark each word's typed lead) */
export function markedRuns(text: string, query: string): Run[] {
  const typed = typedWords(query).sort((a, b) => b.length - a.length);
  const out: Run[] = [];
  const push = (part: string, mark: boolean): void => { if (part) out.push({ text: part, mark }); };
  let from = 0;
  for (const w of words(text, "counted")) {
    const t = typed.find((lead) => w.folded.startsWith(lead));
    if (!t) continue;
    const end = w.ends[Math.min(t.length, w.ends.length) - 1];
    push(text.slice(from, w.at), false);
    push(text.slice(w.at, end), true);
    from = end;
  }
  push(text.slice(from), false);
  return out;
}
