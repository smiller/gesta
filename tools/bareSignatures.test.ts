import { test, expect } from "vitest";
import { bareSignatures, functionsIn, topLevelNamed } from "./bareSignatures.ts";

test("bareSignatures: a function's type parameters and return type go, its parameters are plain names, the types in its body stay", () => {
  expect(bareSignatures("function f<A extends object>(a: A, dir: 1 | -1, ...rest: string[]): { x: A }[] { const b: A = a; return [{ x: b }]; }"))
    .toBe("function f(p1, p2, p3) { const b: A = a; return [{ x: b }]; }");
  expect(bareSignatures("export const g = async (s: \"a\" | \"b\"): Promise<T[\"k\"]> => s;")).toBe("export const g = async (p1) => s;");
  expect(bareSignatures("const h = s => s;")).toBe("const h = p1 => s;");
  expect(bareSignatures("class C { m(a: string): void { a; } constructor(private b: B) { b; } }")).toBe("class C { m(p1) { a; } constructor(p1) { b; } }");
});
test("bareSignatures: a parameter is one plain name whatever its default or its pattern", () => {
  expect(bareSignatures("function f(a: () => number = () => 1, [b, c]: T = [1, 2], { d = \"left\" as Side }: O = {}, e = g(\"x\"), set?: S) {}")).toBe("function f(p1, p2, p3, p4, p5) {}");
});
test("bareSignatures: the type on the variable or the property holding a function goes; any other variable's stays", () => {
  expect(bareSignatures("const f: Named[\"leave\"] = (a) => { a; }; const n: number = 1;")).toBe("const f = (p1) => { a; }; const n: number = 1;");
  expect(bareSignatures("class C { f: (a: 1 | -1) => X = (a) => { a; }; n: number = 1; }")).toBe("class C { f = (p1) => { a; }; n: number = 1; }");
});
test("bareSignatures: a function held in parentheses, or cast, stands alone", () => {
  expect(bareSignatures("const f = ((a) => { a; });")).toBe("const f = (p1) => { a; };");
  expect(bareSignatures("const f = ((a: A) => { a; }) as T, o = { g: ((b) => { b; }) satisfies T };")).toBe("const f = (p1) => { a; }, o = { g: (p1) => { b; } };");
});
test("bareSignatures: a held function that only returns another reads as the one it returns", () => {
  expect(bareSignatures("const f = (a: A): Command => (state, go) => { go(a); };")).toBe("const f = (p1, p2) => { go(a); };");
  expect(bareSignatures("const f = (a: A) => a.map((b) => b);")).toBe("const f = (p1) => a.map((p1) => b);");
});
test("bareSignatures: a function named by a word the CLI passes over, or beyond plain letters, is given another", () => {
  expect(bareSignatures("function get(a) {} const set = (a) => {}, setAll = (a) => {}; function \u00e9t\u00e9(a) {}")).toBe("function get_(p1) {} const set_ = (p1) => {}, setAll = (p1) => {}; function _t__(p1) {}");
});
test("bareSignatures: a function inside another's body has its signature bared too", () => {
  expect(bareSignatures("function f(a: A) { return (b: B): C => { b; }; }")).toBe("function f(p1) { return (p1) => { b; }; }");
});
test("bareSignatures: every line keeps its number, a signature over several lines leaving its breaks", () => {
  expect(bareSignatures("function f(a: {\n  x: 1;\n}, b: B): {\n  y: 2;\n} {\n  return b;\n}")).toBe("function f(p1, p2\n\n)\n\n {\n  return b;\n}");
});

test("topLevelNamed: each function at a file's top level that has no name there, given one, on its own lines, and the rest of the file blank", () => {
  expect(topLevelNamed("const a = 1;\nrun(a, async (x: T, y) => {\n  x;\n}, () => a || 1);\n")).toBe("\nasync function topLevel1(x: T, y) {\n  x;\n}function topLevel2() { return (a || 1); }\n");
  expect(topLevelNamed("list(\n  ({ b }) =>\n    b,\n);")).toBe("\nfunction topLevel1({ b }) \n{ return (b); }\n");
  expect(topLevelNamed("(() => { if (a) b(); })();\nconst e = [function* () { for (;;) yield 1; }];")).toBe("function topLevel1() { if (a) b(); }\nfunction* topLevel2() { for (;;) yield 1; }");
});
test("topLevelNamed: one of a single line that never branches is left out", () => {
  expect(topLevelNamed("run(() => {}, (e) => { say(e); });")).toBe(null);
});
test("topLevelNamed: nothing of a file whose functions all have names, a callback inside one among them", () => {
  expect(topLevelNamed("function f() { run(() => { 1; }); }\nconst g = () => run(() => 1), o = { h: () => 2, i() { 3; } };\nclass C { m() { run(() => 4); } }")).toBe(null);
});

test("functionsIn: the lines of each function of more than one, inner ones too; not one of a single line or expression, nor a callback handed straight to a call, but one called where it stands", () => {
  const text = "function a() {\n  const b = () => {\n    1;\n  };\n}\nrun(() => {\n  2;\n});\nconst c = () => { 3; };\nconst d = () =>\n  4;\nconst e = [(x) => {\n  5;\n}];\n(() => {\n  6;\n})();\n";
  expect(functionsIn(text)).toEqual([{ start: 1, end: 5 }, { start: 2, end: 4 }, { start: 12, end: 14 }, { start: 15, end: 17 }]);
});
