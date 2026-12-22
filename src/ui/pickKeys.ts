interface Mods { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean; altKey: boolean }

export type Step = 1 | -1 | "home" | "end";
const STEPS: Record<string, Step> = { ArrowDown: 1, ArrowUp: -1, Home: "home", End: "end" };
const modified = (e: Mods): boolean => e.shiftKey || e.metaKey || e.ctrlKey || e.altKey;
/* `ends`: Home and End are the list's only where the list holds the focus;
   in a text box they move the caret */
export function listKey(e: { key: string; isComposing: boolean } & Mods, ends = false): "enter" | Step | null {
  if (e.isComposing) return null;
  if (e.key === "Enter") return "enter";
  if (modified(e)) return null;
  const step = STEPS[e.key] ?? null;
  return ends || typeof step !== "string" ? step : null;
}
export function stepped(active: number, by: Step, n: number): number {
  if (!n) return active;
  if (by === "home") return 0;
  if (by === "end") return n - 1;
  return (active + by + n) % n;
}
export const enterKey = (e: { key: string; isComposing: boolean }): boolean => e.key === "Enter" && !e.isComposing;
export const holdsFocus = (tagName: string): boolean => tagName !== "INPUT" && tagName !== "LABEL";
/* `inside`: whether the focus went to an element within the panel, null when to no element */
export const focusLeaves = (inside: boolean | null, nowhereLeaves: boolean): boolean => (inside === null ? nowhereLeaves : !inside);
export function resultKey(e: Parameters<typeof listKey>[0] & { preventDefault(): void }, on: { walk(dir: 1 | -1): void; enter(newTab: boolean): void }): void {
  const k = listKey(e);
  if (k === null) return;
  e.preventDefault();
  if (k === "enter") on.enter(e.metaKey); else if (k === 1 || k === -1) on.walk(k);
}
export const keepsQuery = (key: string, page: boolean): boolean => page && key === "Escape";
