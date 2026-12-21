import { test, expect } from "vitest";
import help from "./help.html?raw";
import { withLinks } from "./helpLinks.ts";

const TOP = '<p class="help-links"><button type="button" data-section="top">↑ Back to top</button></p>\n';
test("the contents name every section in order under the title, and every section ends in a way back to the top", () => {
  const out = withLinks("<h1>T</h1>\n<h2>One</h2><h3>a</h3>\n<h2>Two &amp; three</h2>\n");
  expect(out).toBe('<h1>T</h1><p class="help-links"><button type="button" data-section="0">One</button> · <button type="button" data-section="1">Two &amp; three</button></p>\n<h2>One</h2><h3>a</h3>\n' + TOP + "<h2>Two &amp; three</h2>\n" + TOP);
});
test("the help has a title for its contents to follow, and as many ways back as sections", () => {
  const out = withLinks(help), sections = help.match(/<h2>/g)?.length;
  expect(out.match(/data-section="\d+"/g)?.length).toBe(sections);
  expect(out.match(/data-section="top"/g)?.length).toBe(sections);
});
