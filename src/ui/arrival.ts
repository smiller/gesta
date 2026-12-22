import { entryKey, nsOf, tagParts, type Address } from "../store/keys.ts";
import { hashParts, searchPageAt, standingAddress, type HashParts, type SearchPage } from "../store/nav.ts";
import { registered, unmintedKey } from "../store/lists.ts";
import type { EntryLayer } from "../store/entries.ts";
import { said, type Said } from "../model/alertText.ts";
import { loadState } from "./journalLoad.ts";

export interface ArrivalDeps {
  layer: Pick<EntryLayer, "cache" | "warmed" | "storeReadFailed" | "primeEntry">;
  address: { now(): Address; put(a: Address): void };
  /* what is typed is written, then the act */
  leave(then: () => void): Promise<void>;
  /* the address followed: a results page's, or an entry's (null) */
  came(page: SearchPage | null): void;
  open(h: HashParts): void;
  /* the entry drawn, or the day to draw where none is */
  onScreen(): { address: Address; drawn: boolean };
  refuse(why: Said): void;
}
export interface Arrival {
  /* opens what the address names, or says why not; what is typed is already
     written. Resolves once its row is read: true when the address is
     answered, false when it waits for the load's end */
  follow(): Promise<boolean>;
  /* the load is over, in or failed: true when an address was waiting on it */
  loadEnded(): Promise<boolean>;
}

/* WHAT AN ADDRESS OPENS. An entry the cache lacks is read from its own row
   first, whatever the state of the load. While the entries load, no row
   leaves a day blank and anything else waiting, its name perhaps another's in
   other capitals; a day drawn blank with its row unread was saved blank over
   it (pin: arrival.test › while the entries load)
   (pin: arrival.test › a row refused while the entries load) */
export function arrivals(d: ArrivalDeps): Arrival {
  const { layer, address } = d;
  const keys = (): string[] => Object.keys(layer.cache);
  /* the address not yet answered; at launch, the page's own */
  let waiting: object | null = {};
  /* the noun for what is MISSING: when the root is gone every segment
     under it reads unregistered too, so the depth asked for would call a
     vanished author a book (pin: bridge › an unknown book under a known author) */
  function missingNoun(h: HashParts): string {
    const pp = tagParts(h.tag!), ns = nsOf(h.date)!;
    return pp.sub && registered(keys(), h.date, pp.name) ? ns.subNoun : ns.noun;
  }
  function answer(h: HashParts): void {
    waiting = null;
    if (!unmintedKey(keys(), h.date, h.tag)) { d.open(h); return; }
    /* no row answering is no proof there is none, the whole unread (pin:
       arrival.test › once the load has failed) */
    d.refuse(layer.storeReadFailed ? said("loadFailedFirst") : said("noSuch", { noun: missingNoun(h) }));
    putBack();
  }
  function takeStandingAddress(): void {
    const there = standingAddress(keys(), address.now());
    if (there) address.put(there);
  }
  /* a refusal lands on the entry on screen (pin: bridge › an unknown book is
     refused); with none, the day is followed, not drawn: its row may be unread
     (pin: arrival.test › a refusal puts the address back) */
  function putBack(): void {
    const at = d.onScreen();
    address.put(at.address);
    if (!at.drawn) void follow();
  }
  const rowSettles = (h: HashParts, want: string, read: boolean): boolean => want in layer.cache || (read && !h.tag);
  /* a read answers only while its own address is still the one asked for: a
     later address opened by an earlier read went unread (pin: arrival.test ›
     a later address drops the one still being read) */
  async function readThenAnswer(h: HashParts, want: string): Promise<void> {
    const mine = waiting = {}, asked = address.now(), began = loadState(layer);
    const stillAsked = (act: () => void): Promise<void> => d.leave(() => { if (waiting === mine && address.now() === asked) act(); });
    const read = await layer.primeEntry(want).then(() => true, () => false);
    if (loadState(layer) !== began) await stillAsked(() => { void follow(); });
    else if (began !== "loading" || rowSettles(h, want, read)) await stillAsked(() => { answer(h); });
  }
  async function follow(): Promise<boolean> {
    if (layer.warmed) takeStandingAddress();
    const page = searchPageAt(address.now());
    waiting = null;
    d.came(page);
    if (page) return true;
    const h = hashParts(address.now()), want = entryKey(h.date, h.tag);
    if (want in layer.cache) answer(h); else await readThenAnswer(h, want);
    return !waiting;
  }
  /* what is typed as an address waits is written before it opens (pin:
     entries left and renamed › typed as an address waits for the warm) */
  async function loadEnded(): Promise<boolean> {
    if (!waiting) return false;
    await d.leave(() => { if (waiting) void follow(); });
    return true;
  }
  return { follow, loadEnded };
}
