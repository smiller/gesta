import { describe, it, expect } from "vitest";
import { countLine } from "./resultCount.ts";

describe("the count heading a results list", () => {
  it("counts the matches, one in the singular, the number with its thousands comma; none says nothing, the list's own line saying so", () => {
    expect(countLine(1)).toBe("1 match");
    expect(countLine(1288)).toBe("1,288 matches");
    expect(countLine(0)).toBe("");
  });
  it("on an answer cut at the cap says so in its place, and asks for a narrower search", () => {
    expect(countLine(10000, 10000)).toBe("Showing the first 10,000 matches — narrow your search.");
  });
});
