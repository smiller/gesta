<!-- the search's rows drawn in the entry's place, each a link -->
<script lang="ts">
  import type { SearchState, SearchRow } from "./screen.svelte.ts";
  import type { Here } from "../store/nav.ts";
  import { rowHref, scopeAtWord, CLOSE_NOTE } from "./searchModel.ts";
  import { scrollFor } from "./pickKeys.ts";
  let { search, here }: { search: SearchState; here: Here } = $props();
  const rows = $derived(search.list.rows), active = $derived(search.list.active);
  const placed = $derived(rows.map((r, i) => ({ r, i })));
  const exact = $derived(placed.filter((x) => !x.r.close)), close = $derived(placed.filter((x) => x.r.close));
  const said = $derived(["Search in " + (search.options[scopeAtWord(search.options, search.scope)]?.label ?? "Everything"), search.list.count].filter(Boolean).join(" · "));
  const hits: HTMLElement[] = $state([]);
  let last: unknown = null;
  $effect(() => {
    const at = scrollFor(last, rows, active, false);
    last = rows[active];
    if (at !== null) hits[at]?.scrollIntoView({ block: "nearest" });
  });
</script>

{#snippet listed(items: { r: SearchRow; i: number }[])}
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
    <h1>“{search.answered ?? search.query.trim()}”</h1>
    <p class="said">{said}</p>
    <h2>Exact matches</h2>
    {#if search.list.empty}<p class="empty">{search.list.empty}</p>{:else if !exact.length}<p class="empty">None.</p>{/if}
    {@render listed(exact)}
    {#if search.close !== "unasked"}
      <h2>Close matches</h2>
      <p class="note">{CLOSE_NOTE}</p>
      {#if search.close === "pending"}<p class="empty">Still to come…</p>{:else if !close.length}<p class="empty">None.</p>{/if}
      {@render listed(close)}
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
