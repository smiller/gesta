import { letters, similar, type Decision } from "./harvardMilton.ts";
import type { HocrLine } from "./harvardStrips.ts";

export const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/* a line as read on the printed page, refused where the scans' reading is too far from it to be the same line */
export function pageReading(seen: Record<string, string>, id: string, scans: string): string | undefined {
  const read = seen[id];
  if (read && similar(letters(read), letters(scans)) < 0.85) throw new Error(`${id}: the line read on the page is not this one: ${scans}`);
  return read;
}

interface Reading { at: string; from: string; to: string }
/* the readings for one line, each found in it or refused */
export function corrected(text: string, id: string, readings: Reading[], unread: Set<string>): string {
  for (const r of readings.filter((r) => r.at === id)) {
    if (!text.includes(r.from)) throw new Error(`${id}: no "${r.from}" in ${text}`);
    text = text.replace(r.from, r.to);
    unread.delete(r.at);
  }
  return text;
}
/* the same by whole words, each told to `made` */
export function restoredWords<R extends { from: string; to: string }>(text: string, at: string, readings: R[], made: (r: R) => void): string {
  for (const r of readings) {
    const re = new RegExp(`\\b${r.from}\\b`);
    if (!re.test(text)) throw new Error(`${at}: no "${r.from}" in ${text}`);
    text = text.replace(re, r.to);
    made(r);
  }
  return text;
}

export interface Tally {
  counts: { agreed: number; read: number };
  unconfirmed: string[]; seenRows: string[];
  disputed: { label: string; line: HocrLine }[];
}
export interface ReadLine { id: string; text: string; seen?: string; decisions: Decision[]; line: HocrLine }
const either = (d: Decision): string => `<code>${esc(d.a) || "—"}</code> / <code>${esc(d.b) || "—"}</code>`;
export function tallied(t: Tally, { id, text, seen, decisions, line }: ReadLine): void {
  if (!decisions.length) t.counts.agreed++;
  for (const d of decisions.filter((d) => d.why.startsWith("UNCONFIRMED"))) t.unconfirmed.push(`${id}: ${d.chose}`);
  const hard = decisions.filter((d) => !/the witness's word|a speck|UNCONFIRMED/.test(d.why));
  if (!hard.length) return;
  t.counts.read++;
  t.disputed.push({ label: `${id}\n${text}\n${hard.map((d) => `${d.a || "—"} / ${d.b || "—"} → ${d.chose || "out"}`).join("; ")}`, line });
  t.seenRows.push(`<tr><td class="n">${esc(id)}</td><td>${hard.map(either).join("; ")}</td><td>${seen ? `<b>${esc(seen)}</b>` : "as the scans’ reading has it"}</td></tr>`);
}

/* the edition's line most like the text, of the `span` from `from` on; null where none is like it */
export function nearestLine(lines: string[], from: number, span: number, text: string): number | null {
  let best = -1, at = from;
  for (let k = from; k < from + span && k < lines.length; k++) {
    const s = similar(letters(lines[k]), letters(text));
    if (s > best) { best = s; at = k; }
  }
  return best < 0.5 ? null : at;
}
/* whether either line has a word with none near it in the other */
export function departs(ours: string[], theirs: string[]): boolean {
  const [a, b] = [ours, theirs].map((ws) => ws.map(letters).filter(Boolean));
  const far = (ws: string[], others: string[]): boolean => ws.some((k) => !others.some((v) => similar(k, v) >= 0.6));
  return far(a, b) || far(b, a);
}
export const departureRow = (id: string, text: string, theirs: string): string => `<tr><td class="n">${esc(id)}</td><td>${esc(text)}</td><td class="w">${esc(theirs)}</td></tr>`;
