import type { ErrorOwner } from "../model/alertText.ts";
import { isQuota, readRaw, writeFailure } from "./local.ts";
import { NS } from "./keys.ts";

export interface LineIntervalOptions {
  /* "line numbers not saved", until a choice is kept */
  error: ErrorOwner;
  storage?: () => Pick<Storage, "getItem" | "setItem" | "removeItem">;
}
export interface LineInterval { kept(): number; keep(n: number): void }

/* kept in this browser, out of the entries, so no backup carries it (pin:
   alerts and surfaces › Line numbering kept across a reload) */
const KEY = NS + "lineinterval";
const EVERY_FIFTH = 5;
export function lineInterval({ error, storage }: LineIntervalOptions): LineInterval {
  return {
    kept() {
      const n = parseInt(readRaw(KEY, storage) ?? "", 10);
      return n >= 0 ? n : EVERY_FIFTH;
    },
    keep(n) {
      const failed = writeFailure(KEY, String(n), storage);
      if (failed) error.raise(isQuota(failed.caught) ? "lineNumbersNotSavedFull" : "lineNumbersNotSaved", failed);
      else error.resolve();
    },
  };
}
