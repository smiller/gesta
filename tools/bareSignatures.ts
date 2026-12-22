import { parseAst } from "vite";

type Tree = { type: string; start: number; end: number } & Record<string, unknown>;
interface Cut { start: number; end: number; put: string }
export interface Lines { start: number; end: number }

const isTree = (x: unknown): x is Tree => typeof (x as Tree | null)?.type === "string";
const under = (n: Tree): Tree[] => Object.values(n).flat().filter(isTree);
const isFunction = (n: Tree): boolean => Array.isArray(n.params) && isTree(n.body);
const parsed = (text: string): Tree => parseAst(text, { lang: "ts" }) as unknown as Tree;

const WRAPS = new Set(["ParenthesizedExpression", "TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression"]);
const isBlock = (n: Tree): boolean => /^(?:BlockStatement|FunctionBody)$/.test(n.type);
/* the function a value comes to: out of its casts, and past an arrow whose
   whole body is the function it returns, `(a) => (b) => { … }` */
function unwrapped(n: Tree): Tree {
  if (WRAPS.has(n.type)) return unwrapped(n.expression as Tree);
  const returned = isFunction(n) && !isBlock(n.body as Tree) ? unwrapped(n.body as Tree) : n;
  return isFunction(returned) ? returned : n;
}
const HOLDERS = new Map([["VariableDeclarator", ["id", "init"]], ["PropertyDefinition", ["key", "value"]], ["Property", ["key", "value"]]]);
interface Held { name: Tree; value: Tree; fn: Tree }
function heldIn(n: Tree): Held | null {
  const [name, value] = (HOLDERS.get(n.type) ?? []).map((field) => n[field]);
  if (!isTree(name) || !isTree(value)) return null;
  const fn = unwrapped(value);
  return isFunction(fn) ? { name, value, fn } : null;
}

const cut = (n: unknown): Cut[] => (isTree(n) ? [{ start: n.start, end: n.end, put: "" }] : []);
function parameterCuts(params: Tree[]): Cut[] {
  if (!params.length) return [];
  return [{ start: params[0].start, end: params[params.length - 1].end, put: params.map((_, i) => "p" + (i + 1)).join(", ") }];
}
const signatureCuts = (n: Tree): Cut[] => [...cut(n.typeParameters), ...parameterCuts(n.params as Tree[]), ...cut(n.returnType)];
const PASSED_OVER = /^(?:get|set|is|async|readonly|public|private|protected|static|abstract|declare|override|accessor)$|[^\w$]/;
function nameCuts(n: Tree): Cut[] {
  const name = n.type === "Identifier" ? n.name as string : "";
  return PASSED_OVER.test(name) ? [{ start: n.start, end: n.start + name.length, put: name.replace(/[^\w$]/g, "_") + "_" }] : [];
}
const lastEnd = (...ns: unknown[]): number => Math.max(...ns.filter(isTree).map((n) => n.end));
/* the parser gives no node to parentheses alone, so they are read off the text between the name and its function */
function heldCuts(text: string, n: Tree, { name, value, fn }: Held): Cut[] {
  const named = lastEnd(name, name.typeAnnotation, n.typeAnnotation);
  const opens = [...text.slice(named, value.start).matchAll(/\(/g)].map((m) => ({ start: named + m.index, end: named + m.index + 1, put: "" }));
  const closes = { start: fn.end, end: lastEnd(n, value), put: n.type === "PropertyDefinition" ? ";" : "" };
  return [...nameCuts(name), ...cut(name.typeAnnotation), ...cut(n.typeAnnotation), ...opens, { start: value.start, end: fn.start, put: "" }, closes];
}
function cutsIn(text: string, n: Tree): Cut[] {
  const held = heldIn(n);
  const own = isFunction(n) ? [...(isTree(n.id) ? nameCuts(n.id) : []), ...signatureCuts(n)] : [];
  return [...(held ? heldCuts(text, n, held) : []), ...own, ...under(n).flatMap((c) => cutsIn(text, c))];
}

/* the CodeScene CLI (1.0.58) passes over a function whose signature it cannot
   read, a default of two items, a type such as `1 | -1` or a parameter named
   `set` among them, and scores the file as if it were not there. The line
   breaks inside a cut are kept, so a finding names the line it is on */
export function bareSignatures(text: string): string {
  let out = "", at = 0;
  for (const c of cutsIn(text, parsed(text)).sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (c.start < at) continue;
    out += text.slice(at, c.start) + c.put + text.slice(c.start, c.end).replace(/[^\n]/g, "");
    at = c.end;
  }
  return out + text.slice(at);
}

const CALLS = new Set(["CallExpression", "NewExpression"]);
const isCallback = (n: Tree, parent: Tree | null): boolean => CALLS.has(parent?.type ?? "") && parent?.callee !== n;
/* the functions of more than one line with a body of statements, but for one
   handed straight to a call: the CLI names no such callback */
export function functionsIn(text: string): Lines[] {
  const lineAt = (at: number): number => text.slice(0, at).split("\n").length;
  const walk = (n: Tree, parent: Tree | null): Lines[] => {
    const counts = isFunction(n) && isBlock(n.body as Tree) && !isCallback(n, parent);
    const own = counts ? [{ start: lineAt(n.start), end: lineAt(n.end) }].filter((l) => l.end > l.start) : [];
    return [...own, ...under(n).flatMap((c) => walk(c, n))];
  };
  return walk(parsed(text), null);
}

const BRANCHES = /^(?:If|Conditional|Logical|Switch|For|ForIn|ForOf|While|DoWhile|Try)(?:Statement|Expression)$/;
const branches = (n: Tree): boolean => BRANCHES.test(n.type) || under(n).some(branches);
/* the functions no name leads to, from the file's top level; one inside a
   named function is part of that function. One of a single line that never
   branches holds nothing to score, and named, `() => {}` read as a copy of
   every other (pin: bareSignatures.test › topLevelNamed: one of a single line) */
function unnamedAtTop(text: string, n: Tree): Tree[] {
  if (isFunction(n)) return isTree(n.id) || !(text.slice(n.start, n.end).includes("\n") || branches(n)) ? [] : [n];
  return heldIn(n) || n.type === "MethodDefinition" ? [] : under(n).flatMap((c) => unnamedAtTop(text, c));
}
const breaksOf = (text: string): string => text.replace(/[^\n]/g, "");
/* the CLI scores no function handed straight to a call at a file's top level,
   nor any other without a name there: alone on their lines and named, it does.
   Null where a file has none */
export function topLevelNamed(text: string): string | null {
  const found = unnamedAtTop(text, parsed(text));
  let out = "", at = 0;
  found.forEach((f, i) => {
    const params = f.params as Tree[], body = f.body as Tree;
    const from = params[0]?.start ?? body.start, to = params[params.length - 1]?.end ?? from;
    const own = text.slice(body.start, body.end);
    out += breaksOf(text.slice(at, from)) + (f.async ? "async " : "") + (f.generator ? "function* " : "function ") + "topLevel" + (i + 1) + "(" + text.slice(from, to) + ") "
      + breaksOf(text.slice(to, body.start)) + (isBlock(body) ? own : "{ return (" + own + "); }");
    at = body.end;
  });
  return found.length ? out + breaksOf(text.slice(at)) : null;
}
