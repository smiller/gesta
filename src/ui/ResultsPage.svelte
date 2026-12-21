<!-- the search's rows drawn in the entry's place, each a link -->
<script lang="ts">
  import type { SearchState } from "./screen.svelte.ts";
  import type { Here } from "../store/nav.ts";
  import { rowHref } from "./searchModel.ts";
  import { activeReveal } from "./resultsListModel.ts";
  import { placedRows, pageLines, type Placed } from "./resultsPageModel.ts";
  let { search, here }: { search: SearchState; here: Here } = $props();
  const rows = $derived(search.list.rows), active = $derived(search.list.active);
  const placed = $derived(placedRows(rows));
  const lines = $derived(pageLines(search, { exact: placed.exact.length, close: placed.close.length }));
  const hits: HTMLElement[] = $state([]);
  const reveal = activeReveal();
  $effect(() => {
    const at = reveal(rows, active);
    if (at !== null) hits[at]?.scrollIntoView({ block: "nearest" });
  });
</script>

{#snippet listed(items: Placed[])}
  <ul>
    {#each items as { r, i } (i)}
      <li class="hit" class:active={i === active} bind:this={hits[i]}>
        <a href={rowHref(r.result)}><span class="where">{r.where}</span><span class="snip">{#each r.result.runs as run, k (k)}{#if run.mark}<mark>{run.text}</mark>{:else}{run.text}{/if}{/each}</span></a>
      </li>
    {/each}
  </ul>
{/snippet}

{#if here.kind === "results"}
  <section class="results-page">
    <h1>{lines.heading}</h1>
    <p class="said">{lines.said}</p>
    <h2>Exact matches</h2>
    {#if lines.exactEmpty}<p class="empty">{lines.exactEmpty}</p>{/if}
    {@render listed(placed.exact)}
    {#if lines.close}
      <h2>Close matches</h2>
      <p class="note">{lines.close.note}</p>
      {#if lines.close.empty}<p class="empty">{lines.close.empty}</p>{/if}
      {@render listed(placed.close)}
    {/if}
  </section>
{/if}

<style>
  :global(main:has(> .results-page) > #editor) { display: none; }
  .results-page { margin-top: 24px; }
  h1 { font-size: 1.4em; margin: 0 0 0.2em; overflow-wrap: anywhere; }
  h2 { font-size: 1.1em; margin: 1.2em 0 0.4em; }
  .said, .empty, .note { color: var(--muted); font-family: var(--sans); font-size: 0.85em; margin: 0 0 0.4em; }
  .empty { font-style: italic; }
  ul { list-style: none; margin: 0 0 1.5em; padding: 0; }
  li { border-top: 1px solid var(--rule); scroll-margin-top: calc(var(--masthead-h) + var(--alert-area-h, 0px) + 8px); }
  li.active { background: var(--aside-bg); box-shadow: inset 3px 0 0 var(--accent); }
  a { display: block; padding: 10px 8px; color: inherit; text-decoration: none; }
  .where { display: block; font-family: var(--sans); font-size: 0.85em; font-variant-numeric: tabular-nums; color: var(--accent); margin-bottom: 2px; }
  a:hover .where { text-decoration: underline; }
  .snip { color: var(--muted); font-size: 0.95em; }
  mark { background: var(--glow); color: inherit; }
</style>
