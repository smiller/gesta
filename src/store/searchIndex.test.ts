import { describe, it, expect } from "vitest";
import { searchIndex, fingerprint } from "./searchIndex.ts";
import { memIndexKeeper } from "./indexStore.ts";

describe("searchIndex", () => {
  it("a sub-entry written where it was blank is searched in the order its page now gives", () => {
    const cache: Record<string, string> = { "bookshelf/Poet": "- [Odes](#bookshelf/Poet/Odes)\n- [Elegies](#bookshelf/Poet/Elegies)\n", "bookshelf/Poet/Odes": "o", "bookshelf/Poet/Elegies": "e", "bookshelf/Poet/Letters": "" };
    const idx = searchIndex(cache, (md) => md), tags = () => idx.rows().map((r) => r.tag);
    expect(tags()).toEqual(["Poet", "Poet/Odes", "Poet/Elegies"]);
    cache["bookshelf/Poet/Letters"] = "dear";
    expect(tags()).toEqual(["Poet", "Poet/Elegies", "Poet/Letters", "Poet/Odes"]);
  });
  it("a step reads no entry past its deadline, the first step included", () => {
    const read = new Set<string>(), store: Record<string, string> = { "bookshelf/A": "a", "bookshelf/A/1": "one", "bookshelf/B": "b", "bookshelf/B/1": "one" };
    const cache = new Proxy(store, { get: (t, k: string) => { read.add(k); return t[k]; } });
    let clock = 0;
    const idx = searchIndex(cache, (md) => { clock += 10; return md; }, () => clock);
    expect(idx.step(5)).toEqual({ done: 1, total: 4 });
    expect(read.size).toBe(1);
  });
  it("rows in reading order: the order follows a page whose list moved, no key added or gone", () => {
    const list = (a: string, b: string) => "# Poet\n\n- [" + a + "](#bookshelf/Poet/" + a + ")\n- [" + b + "](#bookshelf/Poet/" + b + ")\n";
    const cache: Record<string, string> = { "bookshelf/Poet": list("Odes", "Elegies"), "bookshelf/Poet/Elegies": "e", "bookshelf/Poet/Odes": "o" };
    const idx = searchIndex(cache, (md) => md);
    const tags = () => idx.rows().map((r) => r.tag);
    expect(tags()).toEqual(["Poet", "Poet/Odes", "Poet/Elegies"]);
    cache["bookshelf/Poet"] = list("Elegies", "Odes");
    expect(tags()).toEqual(["Poet", "Poet/Elegies", "Poet/Odes"]);
  });
  it("rows over the non-blank entries, flattened once and reused until the text moves", () => {
    const cache: Record<string, string> = { "2020-01-01": "One", "2020-01-02": "Two", "commonplace/P": "  ", "commonplace/Q": "Cap İ" };
    let flattens = 0;
    const idx = searchIndex(cache, (md) => { flattens++; return md.trim(); });
    expect(idx.rows()).toEqual([
      { date: "commonplace", tag: "Q", text: "Cap İ", lower: "cap i" },
      { date: "2020-01-02", tag: null, text: "Two", lower: "two" },
      { date: "2020-01-01", tag: null, text: "One", lower: "one" },
    ]);
    expect(flattens).toBe(3);
    idx.rows();
    expect(flattens).toBe(3);
    cache["2020-01-01"] = "One edited";
    expect(idx.rows()[2].text).toBe("One edited");
    expect(flattens).toBe(4);
    delete cache["2020-01-02"];
    expect(idx.rows().length).toBe(2);
  });
  it("an entry whose flatten throws is indexed as its raw markdown, and the build carries on", () => {
    const cache: Record<string, string> = { "2020-01-01": "fine", "commonplace/Bad": "::: grid\nbad\n:::" };
    const idx = searchIndex(cache, (md) => { if (md.includes("bad")) throw new Error("a grid holds only cards"); return md; });
    expect(idx.rows().map((r) => r.text)).toEqual(["::: grid\nbad\n:::", "fine"]);
  });
  it("the chunked build stops at its deadline and resumes, and rows() then hits the memo", () => {
    const cache: Record<string, string> = {};
    for (let i = 0; i < 10; i++) cache["2020-01-" + String(i + 10)] = "entry " + i;
    let clock = 0, flattens = 0;
    const idx = searchIndex(cache, (md) => { flattens++; clock += 1; return md; }, () => clock);
    expect(idx.complete).toBe(false);
    expect(idx.step(3)).toEqual({ done: 3, total: 10 });
    expect(idx.complete).toBe(false);
    expect(idx.step(100)).toEqual({ done: 10, total: 10 });
    expect(idx.complete).toBe(true);
    expect(flattens).toBe(10);
    idx.rows();
    expect(flattens).toBe(10);
  });
});
describe("the index kept between launches", () => {
  it("a fingerprint is the text's own: equal texts alike, a one-letter change and a reordering apart", () => {
    expect(fingerprint("In principio")).toBe(fingerprint("In principio"));
    expect(fingerprint("In principio")).not.toBe(fingerprint("In principiO"));
    expect(fingerprint("ab")).not.toBe(fingerprint("ba"));
  });
  it("an entry whose fingerprint is known takes its kept text unparsed; a changed or new one is parsed and reported made", () => {
    const cache: Record<string, string> = { "commonplace/A": "alpha", "commonplace/B": "beta changed", "commonplace/C": "gamma" };
    let flattens = 0;
    const idx = searchIndex(cache, (md) => { flattens++; return md.toUpperCase(); });
    idx.know({ "commonplace/A": { sig: fingerprint("alpha"), text: "KEPT ALPHA" }, "commonplace/B": { sig: fingerprint("beta"), text: "OLD BETA" }, "commonplace/Gone": { sig: "x", text: "gone" } });
    while (!idx.complete) idx.step(Infinity);
    expect(idx.rows().map((r) => r.text)).toEqual(["KEPT ALPHA", "BETA CHANGED", "GAMMA"]);
    expect(flattens).toBe(2);
    expect(idx.made()).toEqual([{ k: "commonplace/B", sig: fingerprint("beta changed"), text: "BETA CHANGED" }, { k: "commonplace/C", sig: fingerprint("gamma"), text: "GAMMA" }]);
    expect(idx.made()).toEqual([]);
    expect(idx.stale()).toEqual(["commonplace/Gone"]);
    expect(idx.stale()).toEqual([]);
  });
  it("a kept text made by another parser is parsed again; an entry edited twice is kept once, as it now stands", () => {
    const cache: Record<string, string> = { "commonplace/A": "alpha" };
    let flattens = 0;
    const idx = searchIndex(cache, (md) => { flattens++; return md.toUpperCase(); }, undefined, "parser-2");
    idx.know({ "commonplace/A": { sig: "parser-1:" + fingerprint("alpha"), text: "OLD" } });
    while (!idx.complete) idx.step(Infinity);
    expect(idx.rows()[0].text).toBe("ALPHA");
    cache["commonplace/A"] = "alpha one"; idx.rows();
    cache["commonplace/A"] = "alpha two"; idx.rows();
    expect(idx.made()).toEqual([{ k: "commonplace/A", sig: "parser-2:" + fingerprint("alpha two"), text: "ALPHA TWO" }]);
    expect(flattens).toBe(3);
  });
  it("the memory keeper keeps what is saved, and drops what is dropped", async () => {
    const keep = memIndexKeeper();
    await keep.save([{ k: "commonplace/A", sig: "1", text: "a" }, { k: "commonplace/B", sig: "2", text: "b" }]);
    await keep.drop(["commonplace/B"]);
    expect(await keep.load()).toEqual({ "commonplace/A": { sig: "1", text: "a" } });
  });
});
