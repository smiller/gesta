import type { Page, BrowserContext } from "playwright-core";
import type { Published, PublishedName } from "../src/published.ts";

export type { Page, BrowserContext };

/* what the drivers install in the page */
declare global {
  interface Window {
    __published: <K extends PublishedName>(name: K) => Published[K];
    __corner: () => string | undefined;
    __saidMark?: number;
    __pageTop: () => number;
    __writes: number;
    __typed: number;
    __walks: number;
    __pickers: number;
    __pickerAbort: () => void;
    __releaseTyped: () => void;
    __releaseDecodes: () => void;
    __selSeen: boolean;
    __selFrom: unknown[];
    __selUnmoved: () => boolean;
    __selCalls: { m: string; t: number; collapsed: boolean; by: string }[];
    __muts: { t: number; type: string; attr: string; on: string }[];
    __persistAsked: boolean;
    __clip: [Clipboard["write"], Clipboard["writeText"], Document["execCommand"]];
    __storage?: PropertyDescriptor;
    __setItem?: Storage["setItem"];
    __idb: [IDBObjectStore["put"], IDBObjectStore["add"]];
    showDirectoryPicker: (opts?: { mode?: "read" | "readwrite" }) => Promise<unknown>;
  }
}
