interface Mods { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean; altKey: boolean }

export type Step = 1 | -1 | "home" | "end";
const STEPS: Record<string, Step> = { ArrowDown: 1, ArrowUp: -1, Home: "home", End: "end" };
/* `ends`: Home and End are the list's only where the list holds the focus;
   in a text box they move the caret */
export function listKey(e: { key: string; isComposing: boolean } & Mods, ends = false): "enter" | Step | null {
  if (e.isComposing) return null;
  if (e.key === "Enter") return "enter";
  if (e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return null;
  const step = STEPS[e.key];
  return step === undefined || (!ends && typeof step === "string") ? null : step;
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
/* the keys' walk scrolls the active row into view; the pointer's does
   not, or a half-cut row scrolls out from under it (pin: pickKeys.test › scrolls to a row the keys made active) */
export const scrolledTo = (active: number, byPointer: boolean): number | null => (byPointer || active < 0 ? null : active);
/* the active row scrolled to only when it is another row than `last`:
   rows added after it, the close matches arriving, leave a reader's scroll */
export const scrollFor = (last: unknown, rows: readonly unknown[], active: number, byPointer: boolean): number | null => (rows[active] === last ? null : scrolledTo(active, byPointer));
export const keepsQuery = (key: string, page: boolean): boolean => page && key === "Escape";
