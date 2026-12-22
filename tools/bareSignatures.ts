import { parseAst } from "vite";

type Tree = { type: string; start: number; end: number } & Record<string, unknown>;
interface Cut { start: number; end: number; put: string }

const isTree = (x: unknown): x is Tree => typeof (x as Tree | null)?.type === "string";
const under = (n: Tree): Tree[] => Object.values(n).flat().filter(isTree);
const isFunction = (n: Tree): boolean => Array.isArray(n.params) && isTree(n.body);
const holdsFunction = (n: Tree): boolean => isFunction(n) || under(n).some(holdsFunction);

const typeCut = (n: unknown): Cut[] => isTree(n) ? [{ start: n.start, end: n.end, put: "" }] : [];
const defaultCut = (n: Tree): Cut[] => n.type === "AssignmentPattern" && holdsFunction(n.right as Tree) ? [{ ...(n.right as Tree), put: "0" }] : [];
const castCut = (n: Tree): Cut[] => /^TS(As|Satisfies)Expression$/.test(n.type) ? [{ start: (n.expression as Tree).end, end: n.end, put: "" }] : [];
const nameCut = (n: Tree): Cut[] => n.type === "Identifier" && n.optional ? [{ start: n.start + (n.name as string).length, end: n.end, put: "" }] : [];
const listCut = (n: Tree): Cut[] => n.type === "ArrayPattern" ? [{ start: n.start, end: n.end, put: "{}" }] : [];
const parameterCuts = (n: Tree): Cut[] => [...typeCut(n.typeAnnotation), ...nameCut(n), ...listCut(n), ...defaultCut(n), ...castCut(n), ...under(n).flatMap(parameterCuts)];
const signatureCuts = (n: Tree): Cut[] => [...typeCut(n.typeParameters), ...typeCut(n.returnType), ...(n.params as Tree[]).flatMap(parameterCuts)];
const cutsIn = (n: Tree): Cut[] => [...(isFunction(n) ? signatureCuts(n) : []), ...under(n).flatMap(cutsIn)];

/* the CodeScene CLI (1.0.58) passes over a function whose signature it cannot
   read, a default that is itself a function or a type such as `1 | -1` among
   them, and scores the file as if it were not there. The line breaks inside a
   cut are kept, so a finding names the line it is on */
export function bareSignatures(text: string): string {
  let out = "", at = 0;
  for (const c of cutsIn(parseAst(text, { lang: "ts" }) as unknown as Tree).sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (c.start < at) continue;
    out += text.slice(at, c.start) + c.put + text.slice(c.start, c.end).replace(/[^\n]/g, "");
    at = c.end;
  }
  return out + text.slice(at);
}
