import { test, expect } from "vitest";
import { bareSignatures } from "./bareSignatures.ts";

test("bareSignatures: a function's type parameters, parameter types and return type go, the types in its body stay", () => {
  expect(bareSignatures("function f<A extends object>(a: A, dir: 1 | -1, ...rest: string[]): { x: A }[] { const b: A = a; return [{ x: b }]; }"))
    .toBe("function f(a, dir, ...rest) { const b: A = a; return [{ x: b }]; }");
  expect(bareSignatures("export const g = async (s: \"a\" | \"b\"): Promise<T[\"k\"]> => s;")).toBe("export const g = async (s) => s;");
  expect(bareSignatures("class C { m(a: string): void { a; } }")).toBe("class C { m(a) { a; } }");
});
test("bareSignatures: a default that is a function, or holds one, reads as 0; any other default stays", () => {
  expect(bareSignatures("function f(a: () => number = () => 1, b = { c: () => 2 }, d: number = 3) {}")).toBe("function f(a = 0, b = 0, d = 3) {}");
});
test("bareSignatures: a cast inside a default goes, its value staying", () => {
  expect(bareSignatures("function f({ side = \"left\" as Side }: { side?: Side } = {}) {}")).toBe("function f({ side = \"left\" } = {}) {}");
});
test("bareSignatures: an optional mark goes, and a list taken apart in a parameter reads as an empty object", () => {
  expect(bareSignatures("function f(a?: string, b?) {}")).toBe("function f(a, b) {}");
  expect(bareSignatures("function f([a, b]: [string, number], { c, d = 1 }: O) {}")).toBe("function f({}, { c, d = 1 }) {}");
  expect(bareSignatures("const f = ([a, b] = [1, 2]) => a + b;")).toBe("const f = ({} = [1, 2]) => a + b;");
});
test("bareSignatures: a function inside another's body has its signature bared too", () => {
  expect(bareSignatures("function f(a: A) { return (b: B): C => { b; }; }")).toBe("function f(a) { return (b) => { b; }; }");
});
test("bareSignatures: every line keeps its number, a signature over several lines leaving its breaks", () => {
  expect(bareSignatures("function f(a: {\n  x: 1;\n}, b: B): {\n  y: 2;\n} {\n  return b;\n}")).toBe("function f(a\n\n, b)\n\n {\n  return b;\n}");
});
