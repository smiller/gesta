import { createHash } from "node:crypto";
import type { Lines } from "./bareSignatures.ts";

export interface Changed { path: string; was: string | null }
export interface Scored { path: string; before: number | null; after: number; findings: string[]; unseen: Lines[] }
interface Fn { title: string; details?: string; "start-line"?: number; "end-line"?: number }
interface Smell { category: string; functions?: Fn[] }
export interface Review { score?: number | null; review?: Smell[] }

const SCORED = [/^src\/.*\.ts$/, /^tools\/(?!out\/).*\.(ts|mjs)$/, /^one-offs\/(?!out\/).*\.ts$/];
export const inScope = (path: string): boolean => SCORED.some((re) => re.test(path)) && !path.endsWith(".d.ts");

function fromStatus(line: string): Changed | null {
  const [code = "", first = "", second] = line.split("\t");
  if (code.startsWith("R")) return { path: second!, was: first };
  if (code.startsWith("D") || !first) return null;
  return { path: second ?? first, was: code.startsWith("M") ? first : null };
}

export function changedFiles(nameStatus: string, untracked: string[]): Changed[] {
  const tracked = nameStatus.split("\n").map(fromStatus).filter((c): c is Changed => c !== null);
  const fresh = untracked.map((path) => ({ path, was: null }));
  return [...tracked, ...fresh].filter((c) => inScope(c.path));
}

export const refusals = (rows: Scored[]): Scored[] => rows.filter((r) => r.after < (r.before ?? 10) || r.unseen.length > 0);

/* limits every function breaks, so the CLI names each one it reads */
export const NAMES_ALL = JSON.stringify({ rule_sets: [{ matching_content_path: "**/*", rules: [], thresholds: [{ name: "function_cyclomatic_complexity_warning", value: 1 }, { name: "function_lines_of_code_warning", value: 1 }] }] });
export const namedLines = (r: Review): Lines[] => (r.review ?? []).flatMap((s) => s.functions ?? []).map((f) => ({ start: f["start-line"] ?? 0, end: f["end-line"] ?? 0 }));
const holds = (a: Lines, b: Lines): boolean => a.start <= b.start && a.end >= b.end;
/* a function holding others may be named by them alone */
export const unseen = (functions: Lines[], named: Lines[]): Lines[] => functions.filter((f) => !named.some((n) => holds(n, f) || holds(f, n)));

export interface Result { score: number; findings: string[] }
export const lower = (a: Result, b: Result): Result => (b.score < a.score ? b : a);

export const scoreOf = (result: Review): number => result.score ?? 10;

const fnLine = (category: string) => (f: Fn): string =>
  [category, f.title + (f["start-line"] ? " (line " + f["start-line"] + ")" : ""), f.details].filter(Boolean).join(" · ");

export const findingLines = (review: Smell[]): string[] =>
  review.flatMap((s) => (s.functions?.length ? s.functions.map(fnLine(s.category)) : [s.category]));

export const cacheKey = (...parts: string[]): string =>
  createHash("sha256").update(JSON.stringify(parts)).digest("hex");
