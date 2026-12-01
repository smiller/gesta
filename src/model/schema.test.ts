import { test, expect } from "vitest";
import { Schema, type NodeSpec, type TagParseRule } from "prosemirror-model";
import { schema } from "./schema.ts";

const el = (attrs: Record<string, string>, cls = "") => ({
  className: cls,
  dataset: Object.fromEntries(Object.entries(attrs).filter(([k]) => k.startsWith("data-")).map(([k, v]) => [k.slice(5), v])),
  hasAttribute: (k: string) => k in attrs,
  getAttribute: (k: string) => attrs[k] ?? null,
}) as unknown as HTMLElement;
const rule = (name: string): TagParseRule => schema.nodes[name].spec.parseDOM![0] as TagParseRule;

test("every node that draws itself reads itself back", () => {
  const drawn = Object.values(schema.nodes).filter((t) => t.spec.toDOM);
  expect(drawn.length).toBeGreaterThan(20);
  for (const t of drawn) expect(t.spec.parseDOM?.length, t.name).toBeGreaterThan(0);
});

test("a dual-language block draws as a verse block that says so, and reads back dual", () => {
  const v = schema.nodes.verse.create({ start: 568, dual: true }, schema.nodes.line.create(null, schema.text("Est nemus")));
  expect(schema.nodes.verse.spec.toDOM!(v)).toEqual(["div", { class: "verse dual-language", "data-start": "568" }, 0]);
  const getAttrs = rule("verse").getAttrs!;
  expect(getAttrs(el({ "data-start": "568" }, "verse dual-language"))).toEqual({ start: 568, stanza: null, dual: true, facing: null, numbered: false });
  expect(getAttrs(el({}, "verse"))).toEqual({ start: 1, stanza: null, dual: false, facing: null, numbered: false });
});

test("a verse block numbered on both sides draws its right column's first line, and reads it back", () => {
  const v = schema.nodes.verse.create({ start: 179, facing: 244 }, schema.nodes.line.create(null, schema.text("Tres")));
  expect(schema.nodes.verse.spec.toDOM!(v)).toEqual(["div", { class: "verse", "data-start": "179", "data-facing": "244" }, 0]);
  expect(rule("verse").getAttrs!(el({ "data-start": "179", "data-facing": "244" }, "verse"))).toEqual({ start: 179, stanza: null, dual: false, facing: 244, numbered: false });
  /* only a plain verse block has a right column numbered apart */
  expect(rule("verse").getAttrs!(el({ "data-start": "5", "data-facing": "9" }, "verse dual-language"))).toEqual({ start: 5, stanza: null, dual: true, facing: null, numbered: false });
  expect(rule("verse").getAttrs!(el({ "data-stanza": "2", "data-facing": "9" }, "verse"))).toEqual({ start: 1, stanza: 2, dual: false, facing: null, numbered: false });
});

test("a card is read back only from the editor's own copy, which carries data-card", () => {
  expect(rule("card").tag).toBe("div[class^='card-'][data-card]");
  expect(schema.nodes.card.spec.toDOM!(schema.nodes.card.create({ colour: "card-red" }, schema.nodes.paragraph.create()))).toEqual(["div", { class: "card-red", "data-card": "" }, 0]);
});

test("a grid is read back only when it carries data-n; a foreign div.grid is declined", () => {
  const getAttrs = rule("grid").getAttrs!;
  expect(getAttrs(el({}, "grid"))).toBe(false);
  expect(getAttrs(el({ "data-n": "" }, "grid"))).toEqual({ n: null });
  expect(getAttrs(el({ "data-n": "2" }, "grid"))).toEqual({ n: 2 });
});

test("a grid cannot require a card: a card's colour has no default, so the schema refuses card+", () => {
  const nodes = schema.spec.nodes.update("grid", { ...(schema.spec.nodes.get("grid") as NodeSpec), content: "card+" });
  expect(() => new Schema({ nodes, marks: schema.spec.marks })).toThrow(/non-generatable nodes \(card\)/);
});
test("a link's DOM, which copies are made from, carries its address alone", () => {
  expect(schema.marks.link.spec.toDOM!(schema.marks.link.create({ href: "#commonplace/Horace" }), true)).toEqual(["a", { href: "#commonplace/Horace" }, 0]);
});

test("a page label says whether it is a Stephanus number, which the gutter draws bare", async () => {
  expect(schema.nodes.page_label.spec.toDOM!(schema.nodes.page_label.create({ label: "2a" }))).toEqual(["span", { class: "page-label", "data-page": "2a", "data-stephanus": "" }]);
  expect(schema.nodes.page_label.spec.toDOM!(schema.nodes.page_label.create({ label: "212" }))).toEqual(["span", { class: "page-label", "data-page": "212" }]);
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../editor/editor.css", import.meta.url), "utf8");
  expect(css).toMatch(/\.page\.paged \.page-label\[data-stephanus\]::after \{\s*content: attr\(data-page\);/);
});

test("a page label that is a section number carries its digits, which the gutter draws bare", async () => {
  expect(schema.nodes.page_label.spec.toDOM!(schema.nodes.page_label.create({ label: "§9" }))).toEqual(["span", { class: "page-label", "data-page": "§9", "data-section": "9" }]);
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../editor/editor.css", import.meta.url), "utf8");
  expect(css).toMatch(/\.page\.paged \.page-label\[data-section\]::after \{\s*content: attr\(data-section\);/);
});

test("a skipped line number is never selected, and stands only in verse", () => {
  expect(schema.nodes.skip.spec.selectable).toBe(false);
  expect(schema.nodes.verse.contentMatch.matchType(schema.nodes.skip)).not.toBeNull();
  expect(schema.nodes.prose.contentMatch.matchType(schema.nodes.skip)).toBeNull();
});
