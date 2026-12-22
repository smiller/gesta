import { LINE_BREAK_RE } from "../model/grammar.ts";

/* one text edited in two places since `base` */
export interface Edited { base: string; here: string; there: string }
interface Lines { base: string[]; here: string[]; there: string[] }

const linesOf = (text: string): string[] => text.replace(LINE_BREAK_RE, "\n").split("\n");
/* how many lines the longest run common to a from i and b from j holds */
function commonRuns(a: string[], b: string[]): number[][] {
  const runs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      runs[i][j] = a[i] === b[j] ? runs[i + 1][j + 1] + 1 : Math.max(runs[i + 1][j], runs[i][j + 1]);
  return runs;
}
/* where each line of a stands in b, the lines that kept their order */
function matched(a: string[], b: string[]): Map<number, number> {
  const runs = commonRuns(a, b), at = new Map<number, number>();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) at.set(i++, j++);
    else if (runs[i + 1][j] >= runs[i][j + 1]) i++;
    else j++;
  }
  return at;
}
/* the lines not in `gone`, each of its lines taking out one alike */
function without(lines: string[], gone: string[]): string[] {
  const left = [...gone];
  return lines.filter((l) => {
    const i = left.indexOf(l);
    if (i >= 0) left.splice(i, 1);
    return i < 0;
  });
}
/* a stretch both sides changed: a line either took out is gone, and what each
   put in stands, one put in by both once */
function bothChanged({ base, here, there }: Lines): string[] {
  const added = without(there, base), kept = without(there, added);
  const removedHere = without(base, here), mine = without(here, base), standing = without(kept, removedHere);
  return [...standing, ...added, ...without(mine, added)];
}
const same = (a: string[], b: string[]): boolean => a.length === b.length && a.every((l, i) => l === b[i]);
function combined(part: Lines): string[] {
  if (same(part.here, part.base) || same(part.here, part.there)) return part.there;
  return same(part.there, part.base) ? part.here : bothChanged(part);
}
/* a line changed in both places stands twice, as neither can be known to be
   the one meant */
export function combinedLines(e: Edited): string {
  const all: Lines = { base: linesOf(e.base), here: linesOf(e.here), there: linesOf(e.there) };
  const inHere = matched(all.base, all.here), inThere = matched(all.base, all.there), out: string[] = [];
  const from = { base: 0, here: 0, there: 0 };
  const upTo = (base: number, here: number, there: number): void => {
    out.push(...combined({ base: all.base.slice(from.base, base), here: all.here.slice(from.here, here), there: all.there.slice(from.there, there) }));
    Object.assign(from, { base: base + 1, here: here + 1, there: there + 1 });
  };
  all.base.forEach((line, i) => {
    const h = inHere.get(i), t = inThere.get(i);
    if (h === undefined || t === undefined) return;
    upTo(i, h, t);
    out.push(line);
  });
  upTo(all.base.length, all.here.length, all.there.length);
  return out.join("\n");
}
