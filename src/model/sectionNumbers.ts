import { SECTION_SRC } from "./grammar.ts";

const SECTION = new RegExp(`^${SECTION_SRC}$`);
const ASK = /^§?(\d+)$/;

export type SectionAsk = { kind: "nothing" } | { kind: "notANumber"; typed: string } | { kind: "section"; label: string; asked: string };

export const isSectionNumber = (label: string): boolean => SECTION.test(label);
export const sectionDigits = (label: string): string => label.slice(1);

export function askedSection(typed: string): SectionAsk {
  const t = typed.trim();
  if (!t) return { kind: "nothing" };
  const m = ASK.exec(t);
  const digits = m && String(+m[1]);
  return digits ? { kind: "section", label: "§" + digits, asked: digits } : { kind: "notANumber", typed: t };
}

export function sectionRun(from: string, to?: string | null): string {
  if (!to || from === to) return sectionDigits(from);
  return sectionDigits(from) + "-" + sectionDigits(to);
}

export function sectionSpans(labels: string[]): string {
  const ns = [...new Set(labels.map((l) => +sectionDigits(l)))].sort((a, b) => a - b);
  const spans: string[] = [];
  let start = 0;
  for (let i = 1; i <= ns.length; i++) {
    if (i < ns.length && ns[i] === ns[i - 1] + 1) continue;
    spans.push(i - 1 === start ? String(ns[start]) : ns[start] + "–" + ns[i - 1]);
    start = i;
  }
  return spans.join(", ");
}
