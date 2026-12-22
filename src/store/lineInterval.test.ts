import { test, expect } from "vitest";
import { lineInterval } from "./lineInterval.ts";

function rig(text: string | null = null) {
  const said: string[] = [], b = { text, failing: null as Error | null };
  const storage = () => ({ getItem: () => b.text, setItem: (_: string, v: string) => { if (b.failing) throw b.failing; b.text = v; }, removeItem: () => {} });
  const error = { raise: ((id: string, o: { caught: unknown }) => { said.push(id + " " + (o.caught as Error).name); }) as never, resolve: () => { said.push("resolved"); } };
  return { b, said, lines: lineInterval({ error, storage }) };
}
test("the interval kept is read back; none kept, or one that is no interval, is 5", () => {
  for (const [text, n] of [["10", 10], ["0", 0], [null, 5], ["x", 5], ["-3", 5]] as const) expect(rig(text).lines.kept()).toBe(n);
  const r = rig();
  r.lines.keep(15);
  expect(r.lines.kept()).toBe(15);
});
test("a choice that cannot be kept says the storage is full only when it is, and the next one kept takes the error down", () => {
  const { b, said, lines } = rig("1");
  b.failing = new DOMException("full", "QuotaExceededError");
  lines.keep(5);
  b.failing = new DOMException("blocked", "SecurityError");
  lines.keep(10);
  b.failing = null;
  lines.keep(10);
  expect(said).toEqual(["lineNumbersNotSavedFull QuotaExceededError", "lineNumbersNotSaved SecurityError", "resolved"]);
});
