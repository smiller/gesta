import { readFileSync, writeFileSync } from "node:fs";

const NOTE = "The help the app opens with ⌃⌘H, written from `src/ui/help.html` by\n`node tools/helpPage.ts`; a test fails when the two differ.";
const heading = (_: string, level: string, words: string): string => "\n\n" + "#".repeat(+level) + " " + words + "\n\n";

/* a blank line inside a table or a list would end it as GitHub reads the page, so none is left but round a heading */
export function helpPage(help: string): string {
  const body = help.replace(/<!--.*?-->/g, "").replace(/\n\s*\n/g, "\n").replace(/<h([1-6])>(.*?)<\/h\1>/g, heading);
  const [title, ...rest] = body.trim().split(/\n{2,}/);
  return [title, NOTE, ...rest].join("\n\n") + "\n";
}

if (import.meta.url === "file://" + process.argv[1]) writeFileSync("docs/help.md", helpPage(readFileSync("src/ui/help.html", "utf8")));
