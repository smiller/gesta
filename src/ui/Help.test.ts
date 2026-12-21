import { describe, it, expect } from "vitest";
import { render } from "svelte/server";
import Help from "./Help.svelte";
import { SEARCH_CAP } from "../store/search.ts";

describe("Help", () => {
  it("hidden when closed; open, the help text with its key table", () => {
    expect(render(Help, { props: { open: false, onEscape() {} } }).body).toMatch(/<section class="helppanel[^>]* hidden/);
    const html = render(Help, { props: { open: true, onEscape() {} } }).body;
    expect(html).not.toMatch(/<section class="helppanel[^>]* hidden/);
    expect(html).toContain("Custom keys");
    expect(html).toContain("⌃⌘G");
    expect(html).toContain("⌃⌘R is already used for references, so ⌃⌘E (for exchange) is used for replace");
  });
  it("can hold the keys, so the arrows scroll it", () => {
    expect(render(Help, { props: { open: true, onEscape() {} } }).body).toMatch(/<section class="helppanel[^"]*" tabindex="-1"/);
  });
  it("opens with its title, Help, above every section", () => {
    const html = render(Help, { props: { open: true, onEscape() {} } }).body;
    expect([...html.matchAll(/<h[1-6]>([^<]*)</g)][0][0]).toBe("<h1>Help<");
  });
  it("names the search's cap wherever it counts matches", () => {
    const html = render(Help, { props: { open: true, onEscape() {} } }).body;
    const named = [...html.matchAll(/\b(?:first|past) (\d[\d,]*)|(\d[\d,]*) matches/g)].map((m) => m[1] ?? m[2]);
    expect(named.length).toBeGreaterThan(0);
    expect(new Set(named)).toEqual(new Set([SEARCH_CAP.toLocaleString("en-US")]));
  });
});
