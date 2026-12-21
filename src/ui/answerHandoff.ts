import type { SearchRow, CloseState } from "./screen.svelte.ts";
import type { ScopeOption } from "./searchModel.ts";
import type { ResultsList } from "./resultsListModel.ts";
import type { SearchPage } from "../store/nav.ts";

export interface Handed { q: string; scope: string; options: ScopeOption[]; list: ResultsList<SearchRow>; close: CloseState }
export interface Wire { post(m: unknown): void; listen(f: (m: unknown) => void): void }
/* past this a tab answers for itself: a handed answer is worth taking only
   while it beats reading the store, and on the whole backup it was heard
   21–28 ms after the ask */
const WAIT_MS = 250;
interface Ask { ask: number; q: string; scope: string }
interface Answer { answer: number; handed: Handed }
const isAsk = (m: unknown): m is Ask => typeof (m as Ask)?.ask === "number";
const isAnswer = (m: unknown): m is Answer => typeof (m as Answer)?.answer === "number";
export function answerHandoff(wire: Wire, held: (q: string, scope: string) => Handed | null): { ask(page: SearchPage, got: (h: Handed) => void): void } {
  let waiting: { id: number; got: (h: Handed) => void } | null = null;
  wire.listen((m) => {
    if (isAsk(m)) { const h = held(m.q, m.scope); if (h) wire.post({ answer: m.ask, handed: h }); }
    else if (isAnswer(m) && waiting?.id === m.answer) { const w = waiting; waiting = null; w.got(m.handed); }
  });
  return {
    ask: (page, got) => {
      const id = Math.random();
      waiting = { id, got };
      setTimeout(() => { if (waiting?.id === id) waiting = null; }, WAIT_MS);
      wire.post({ ask: id, q: page.q, scope: page.scope });
    },
  };
}
