import { asAddress } from "./keys.ts";
import { hashParts, internalHash } from "./nav.ts";
import { parseMarkdown } from "../model/parse.ts";
import { schema } from "../model/schema.ts";
import { firstHeading } from "./headings.ts";
import { escapeRe } from "./reference.ts";

export const under = (tag: string, root: string): boolean => tag === root || tag.startsWith(root + "/");

const namesUnder = (href: string, ns: string, root: string): boolean => {
  if (!href.startsWith("#" + ns + "/")) return false;
  const p = hashParts(asAddress(href));
  return p.date === ns && !!p.tag && under(p.tag, root);
};
const linkInto = (ns: string, root: string) => (href: string): boolean => namesUnder(href, ns, root);
/* a full URL counted only where it opens this copy of the app (pin:
   lifecycle.test › its parent's link by this page's full URL) */
export const linkHere = (ns: string, root: string, docHref: string = location.href) => (href: string): boolean =>
  namesUnder(internalHash(href, docHref) ?? "", ns, root);
/* every node's link, a picture's too, a full URL cut to its fragment (pin:
   refile.test › a link by its full URL, or around a picture) */
function linkFragments(md: string): string[] {
  const out: string[] = [];
  parseMarkdown(md).descendants((n) => {
    const link = schema.marks.link.isInSet(n.marks);
    if (link) out.push((link.attrs.href as string).replace(/^[^#]+/, ""));
  });
  return out;
}
/* read by the key each link names, never by the text's spelling, which took
   "Draft" for "draft" (pin: refile.test › a name differing only in its
   capitals) (pin: refile.test › a text that does not parse) */
export function pointsInto(ns: string, root: string): (md: string) => boolean {
  const may = mayName(ns, root), into = linkInto(ns, root);
  return (md) => {
    if (!md.includes("#" + ns + "/")) return false;
    try { return linkFragments(md).some(into); } catch { return may(md); }
  };
}
/* a bare address runs to the space after it, so where it ends is not
   known: every stop at a closing bracket or a quote is tried, a name
   holding either being read whole (pin: refile.test › a name with a
   straight apostrophe or brackets) */
function readings(m: RegExpMatchArray): string[] {
  if (m[1] !== undefined) return [m[1]];
  const run = m[2], out = [run];
  for (let i = run.length - 1; i > 0; i--) if (run[i] === ")" || run[i] === "'") out.push(run.slice(0, i));
  return out;
}
/* every address in the namespace the text holds, read as an address without
   parsing the text: a link, a link's definition, a full URL, bracketed or not.
   An entry with none under `root` cannot link there, and is not parsed (pin:
   refile.test › mayName) */
export function mayName(ns: string, root: string): (md: string) => boolean {
  const re = new RegExp("<[^<>\\n]*#" + escapeRe(ns) + "/([^<>\\n]*)>|#" + escapeRe(ns) + "/([^\\s\"<>\\]]*)", "g");
  return (md) => {
    if (md.indexOf("#" + ns + "/") === -1) return false;
    for (const m of md.matchAll(re)) if (readings(m).some((path) => namesUnder("#" + ns + "/" + path, ns, root))) return true;
    return false;
  };
}
/* null when the page already has its title */
export function withHeading(md: string, name: string): string | null {
  if (firstHeading(md)) return null;
  return "# " + name + "\n" + (md.trim() ? "\n" + md : "");
}
/* every entry outside the move holding an address under `root`, in any
   spelling: a narrower text test once skipped links that did need rewriting
   (pin: lifecycle.test › a link spelled with an encoded slash) */
export function linkingKeys(cache: Record<string, string>, ns: string, root: string, moves: Record<string, string>): string[] {
  const copies = new Set(Object.values(moves));
  const may = mayName(ns, root);
  return Object.keys(cache).filter((k) => !(k in moves) && !copies.has(k) && may(cache[k]));
}
export function linkedFrom(cache: Record<string, string>, ns: string, root: string, going: string[]): string[] {
  const may = mayName(ns, root), points = pointsInto(ns, root);
  return Object.keys(cache).filter((k) => !going.includes(k) && may(cache[k]) && points(cache[k])).sort();
}
