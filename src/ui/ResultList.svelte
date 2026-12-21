<!-- Hung BELOW the whole masthead as an overlay: out of flow, so a long
     answer cannot grow the sticky masthead until it swallows the viewport;
     its height is the window less the masthead, in the containing block's
     own coordinates, so it is never measured and never stale. ONE
     HIGHLIGHT, the active row's, which the pointer moves only by MOVING:
     the list drops onto wherever the pointer already rests, and a row
     under it was taken for the top match (pin: search › after ↓). -->
<script lang="ts" generics="T">
  import type { Snippet } from "svelte";
  import { scrollFor } from "./pickKeys.ts";
  import type { ResultsList } from "./resultsListModel.ts";
  let { name, list, key, onPick, onHover, row, aside, divider = null }: {
    name: string;
    list: ResultsList<T>;
    key: (r: T, i: number) => unknown;
    onPick: (i: number) => void;
    onHover: (i: number) => void;
    row: Snippet<[T]>;
    /* drawn at the count line's right */
    aside?: Snippet;
    /* a line drawn before the row `at` */
    divider?: { at: number; text: string } | null;
  } = $props();
  /* a walk hands over a new list holding the same rows: read through their
     own derived, the rows are not drawn again on each arrow. Over a capped
     answer of 10,000 rows in Helium a step took 21-23 ms read off the list,
     16.7 ms through these. The scroll reads the list itself, so a new answer
     whose first row is active as before still scrolls to it (pin: results
     list layout › a new answer after a scroll) */
  const rows = $derived(list.rows), active = $derived(list.active);
  const hits: HTMLElement[] = $state([]);
  let countHeight = $state(0);
  let byPointer = false, last: unknown = null;
  $effect(() => {
    const at = scrollFor(last, rows, list.active, byPointer);
    last = rows[list.active];
    byPointer = false;
    if (at !== null) hits[at]?.scrollIntoView({ block: "nearest" });
  });
</script>

<!-- the count's own height: a row the keys walk up to is never scrolled
     under it (pin: results list layout › walked back up under the count) -->
<ul class="results {name}" hidden={!rows.length && !list.empty && !list.count} style:scroll-padding-top={list.count ? countHeight + "px" : null}>
  {#if list.count}<li class="count" bind:offsetHeight={countHeight}>{list.count}{#if aside}{@render aside()}{/if}</li>{/if}
  {#if list.empty}<li class="empty">{list.empty}</li>{/if}
  {#each rows as r, i (key(r, i))}
    {#if divider?.at === i}<li class="divider">{divider.text}</li>{/if}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
    <li class="hit" bind:this={hits[i]} class:active={i === active} onmousemove={() => { if (i !== active) { byPointer = true; onHover(i); } }} onclick={() => onPick(i)}>{@render row(r)}</li>
  {/each}
</ul>

<style>
  .results {
    list-style: none; margin: 0; padding: 0;
    position: absolute;
    /* 100% ends 2px short of the alert area's foot, a border and a rule between: the 2px meets it */
    top: calc(100% + var(--alert-area-h, 0px) + 2px);
    left: 0;
    right: 0;
    max-height: calc(100vh - 100% - var(--alert-area-h, 0px) - 8px);
    overflow-y: auto;
    background: var(--card-bg);
    border-bottom: 1px solid var(--rule);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  }
  /* an empty list would hang a stray rule across the window; `hidden`
     rather than :empty, which the compiler's comment markers defeat */
  .results[hidden] { display: none; }
  .results li { border-top: 1px solid var(--rule); cursor: pointer; }
  .results li:first-child { border-top: none; }
  .results li.active { background: var(--aside-bg); box-shadow: inset 3px 0 0 var(--accent); }
  .results .empty, .results .count, .results .divider { color: var(--muted); font-style: italic; cursor: default; }
  .results .divider { border-top: 1px solid var(--rule); }
  .results .count { position: sticky; top: 0; z-index: 1; background: var(--card-bg); border-bottom: 1px solid var(--rule); }
</style>
