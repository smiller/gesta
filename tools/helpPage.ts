import { readFileSync, writeFileSync } from "node:fs";

const NOTE = `The help the app opens with ⌃⌘H, written from \`src/ui/help.html\` by
\`node tools/helpPage.ts\`. It is kept in step with the app by three rules: a
test fails when this page and the help differ; tests look up the help's keys,
blocks, card colours, reference directives and ⟨ ⟩ marks in the code; and a
commit that adds, fixes or takes back something in the app is refused unless it
changes the help or says why it need not. Whether a sentence is still true, no
test can tell: that is read by whoever makes the change.`;
const heading = (_: string, level: string, words: string): string => "\n\n" + "#".repeat(+level) + " " + words + "\n\n";

/* a blank line inside a table or a list would end it as GitHub reads the page, so none is left but round a heading */
export function helpPage(help: string): string {
  const body = help.replace(/<!--.*?-->/g, "").replace(/\n\s*\n/g, "\n").replace(/<h([1-6])>(.*?)<\/h\1>/g, heading);
  const [title, ...rest] = body.trim().split(/\n{2,}/);
  return [title, NOTE, ...rest].join("\n\n") + "\n";
}

if (import.meta.url === "file://" + process.argv[1]) writeFileSync("docs/help.md", helpPage(readFileSync("src/ui/help.html", "utf8")));
