import { STEPHANUS_SRC, SECTION_SRC, PAGE_ARABIC } from "./grammar.ts";
import { elideRange } from "./elision.ts";

export type LabelKind = "stephanus" | "section" | "page";
export type AloneKind = Exclude<LabelKind, "page">;
export interface PageLabelRun { kind: LabelKind; from: string; to: string }
type GotoBox = "Go to passage" | "Go to section";
interface Kind {
  kind: LabelKind;
  is(label: string): boolean;
  named(from: string, to: string): string;
  attrs(label: string): Record<string, string>;
  /* an entry holding labels of this kind asks for nothing else, in this one box */
  alone: GotoBox | null;
}

const STEPHANUS = new RegExp(`^${STEPHANUS_SRC}$`);
const SECTION = new RegExp(`^${SECTION_SRC}$`);
export const stephanusPage = (n: string): string => /^\d+/.exec(n)![0];
export const sectionDigits = (label: string): string => label.slice(1);

const plainArabic = (s: string): boolean => PAGE_ARABIC.test(s) && String(+s) === s;
/* a Stephanus number never takes "p." (pin: pageLabels.test › a Stephanus run is named bare) */
function stephanusRun(from: string, to: string): string {
  if (from === to) return from;
  return from + "-" + (stephanusPage(from) === stephanusPage(to) ? to.slice(-1) : to);
}
const sectionRun = (from: string, to: string): string => (from === to ? sectionDigits(from) : sectionDigits(from) + "-" + sectionDigits(to));
function pagesRun(from: string, to: string): string {
  if (from === to) return "p. " + from;
  return "pp. " + ([from, to].every(plainArabic) ? elideRange(+from, +to) : from + "-" + to);
}

/* THE ORDER IS THE PRECEDENCE: an entry holding Stephanus numbers goes by
   them before its sections, and by either before its pages (pin:
   pageLabels.test › an entry holding Stephanus numbers goes by them) */
const KINDS: Kind[] = [
  { kind: "stephanus", is: (l) => STEPHANUS.test(l), named: stephanusRun, attrs: () => ({ "data-stephanus": "" }), alone: "Go to passage" },
  { kind: "section", is: (l) => SECTION.test(l), named: sectionRun, attrs: (l) => ({ "data-section": sectionDigits(l) }), alone: "Go to section" },
  { kind: "page", is: () => true, named: pagesRun, attrs: () => ({}), alone: null },
];
const rowOf = (label: string): Kind => KINDS.find((k) => k.is(label))!;
const row = (kind: LabelKind): Kind => KINDS.find((k) => k.kind === kind)!;

export const pageLabelKind = (label: string): LabelKind => rowOf(label).kind;
export const labelAttrs = (label: string): Record<string, string> => rowOf(label).attrs(label);
/* A RUN IS ONE KIND: one ending on a label of another kind ends at its start
   (pin: pageLabels.test › a run is one kind) */
export function runOf(from: string, to?: string | null): PageLabelRun {
  const kind = pageLabelKind(from);
  return { kind, from, to: to && pageLabelKind(to) === kind ? to : from };
}
export const runName = (run: PageLabelRun): string => row(run.kind).named(run.from, run.to);
export function aloneKind(labels: string[]): { kind: AloneKind; box: GotoBox } | null {
  const k = KINDS.find((x) => x.alone && labels.some((l) => x.is(l)));
  return k ? { kind: k.kind as AloneKind, box: k.alone! } : null;
}

const STEPHANUS_ASK = /^(\d+)([a-e]?)$/;
export interface StephanusSought { kind: "number" | "page"; asked: string; page: string }
export type StephanusAsk = { kind: "nothing" } | { kind: "notANumber"; typed: string } | StephanusSought;
export function askedStephanus(typed: string): StephanusAsk {
  const t = typed.trim(), asked = t.toLowerCase();
  if (!asked) return { kind: "nothing" };
  const m = STEPHANUS_ASK.exec(asked);
  if (!m) return { kind: "notANumber", typed: t };
  return { kind: m[2] ? "number" : "page", asked, page: m[1] };
}

const SECTION_ASK = /^§?(\d+)$/;
export type SectionAsk = { kind: "nothing" } | { kind: "notANumber"; typed: string } | { kind: "section"; label: string; asked: string };
export function askedSection(typed: string): SectionAsk {
  const t = typed.trim();
  if (!t) return { kind: "nothing" };
  const m = SECTION_ASK.exec(t);
  const digits = m && String(+m[1]);
  return digits ? { kind: "section", label: "§" + digits, asked: digits } : { kind: "notANumber", typed: t };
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
