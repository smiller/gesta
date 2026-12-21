/* buttons, not anchors: the address's hash is the entry's */
const link = (to: string | number, text: string): string => `<button type="button" data-section="${to}">${text}</button>`;
const row = (links: string[]): string => `<p class="help-links">${links.join(" · ")}</p>`;

export function withLinks(help: string): string {
  const [head, ...sections] = help.split(/(?=<h2>)/), back = row([link("top", "↑ Back to top")]) + "\n";
  const names = sections.map((s, i) => link(i, /<h2>(.*?)<\/h2>/.exec(s)?.[1] ?? ""));
  return head.replace("</h1>", () => "</h1>" + row(names)) + sections.map((s) => s + back).join("");
}
