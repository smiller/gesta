import { describe, it, expect } from "vitest";
import { render } from "svelte/server";
import Help from "./Help.svelte";
import { SEARCH_CAP } from "../store/search.ts";

describe("Help", () => {
  it("hidden when closed; open, the help text with its key table", () => {
    expect(render(Help, { props: { open: false } }).body).toMatch(/<section class="helppanel[^"]*" hidden/);
    const html = render(Help, { props: { open: true } }).body;
    expect(html).not.toMatch(/<section class="helppanel[^"]*" hidden/);
    expect(html).toContain("Custom keys");
    expect(html).toContain("⌃⌘G");
    expect(html).toContain("⌃⌘R is already used for references, so ⌃⌘E (for exchange) is used for replace");
  });
  it("names the search's cap wherever it counts matches", () => {
    const html = render(Help, { props: { open: true } }).body;
    const named = [...html.matchAll(/\b(?:first|past) (\d[\d,]*)|(\d[\d,]*) matches/g)].map((m) => m[1] ?? m[2]);
    expect(named.length).toBeGreaterThan(0);
    expect(new Set(named)).toEqual(new Set([SEARCH_CAP.toLocaleString("en-US")]));
  });
});
