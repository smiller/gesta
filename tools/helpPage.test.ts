import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { helpPage } from "./helpPage.ts";

test("helpPage: the headings are markdown's, each apart from what is beside it, and the lists and tables stay as they are", () => {
  const page = helpPage("<!-- help:begin -->\n<h1>Help</h1>\n<h2>Keys</h2>\n<h3>Marks in &lt; &gt;</h3>\n<table>\n<tr><td>a</td></tr>\n</table>\n<h2>Finding</h2>\n<ul>\n<li>b</li>\n</ul>\n<!-- help:end -->\n");
  expect(page).toMatch(/^# Help\n\n[^#<]+\n\n## Keys\n\n### Marks in &lt; &gt;\n\n<table>\n<tr><td>a<\/td><\/tr>\n<\/table>\n\n## Finding\n\n<ul>\n<li>b<\/li>\n<\/ul>\n$/);
});
test("helpPage: nothing of the app's help is lost, its words the same in the same order", () => {
  const help = readFileSync("src/ui/help.html", "utf8"), words = (s: string): string => s.replace(/<!--.*?-->|<[^>]*>|^#+ /gm, " ").split(/\s+/).filter(Boolean).join(" ");
  const [title, , ...rest] = helpPage(help).split("\n\n");
  expect(words([title, ...rest].join("\n\n"))).toBe(words(help));
});
test("docs/help.md is the page the app's help makes: `node tools/helpPage.ts` writes it again", () => {
  expect(readFileSync("docs/help.md", "utf8")).toBe(helpPage(readFileSync("src/ui/help.html", "utf8")));
});
