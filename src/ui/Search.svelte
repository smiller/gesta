<!-- The keys live on the INPUT: the arrows belong to whatever else has
     focus, and the select's arrows open its own list. -->
<script lang="ts">
  import type { SearchState } from "./screen.svelte.ts";
  import type { Here } from "../store/nav.ts";
  import { optionGroups, searchShown, pageHref, closeFrom, scopeAtWord, CLOSE_DIVIDER } from "./searchModel.ts";
  import { publish } from "../published.ts";
  import { resultKey, keepsQuery } from "./pickKeys.ts";
  import ResultList from "./ResultList.svelte";
  let { search, here, onToggle, onQuery, onScope, onWalk, onEnter, onPick, onHover }: {
    search: SearchState;
    here: Here;
    onToggle: (open: boolean) => void;
    onQuery: (q: string) => void;
    onScope: (at: number) => void;
    onWalk: (dir: 1 | -1) => void;
    onEnter: (newTab: boolean) => void;
    onPick: (i: number) => void;
    onHover: (i: number) => void;
  } = $props();
  $effect(() => { publish("search", searchShown(search, here)); });
  let input: HTMLInputElement | undefined = $state();
  export function focusInput(): void { input?.focus(); }
  const groups = $derived(optionGroups(search.options));
  const closeAt = $derived(closeFrom(search.list));
</script>

<!-- the label opens the row through the state, never the browser: a render
     landing between the browser's toggle and its event shut it again (pin:
     reader › Search clicked under a redraw) -->
<details class="page-search" open={search.open}>
  <summary onclick={(e) => { e.preventDefault(); onToggle(!search.open); }}>Search</summary>
  <div class="page-search-body">
    <select aria-label="Search scope" value={scopeAtWord(search.options, search.scope)} onchange={(e) => onScope(+e.currentTarget.value)}>
      {#each groups as g (g.at[0])}
        {#if g.group}<optgroup label={g.group}>{#each g.at as i (i)}<option value={i}>{search.options[i].label}</option>{/each}</optgroup>
        {:else}{#each g.at as i (i)}<option value={i}>{search.options[i].label}</option>{/each}{/if}
      {/each}
    </select>
    <input type="search" class="search-input" placeholder="Search" aria-label="Search entries" autocomplete="off"
      bind:this={input} value={search.query} oninput={(e) => onQuery(e.currentTarget.value)} onkeydown={(e) => { if (keepsQuery(e.key, here.kind === "results")) e.preventDefault(); resultKey(e, { walk: onWalk, enter: onEnter }); }}>
    {#if here.kind !== "results"}
      <ResultList name="search-results" list={search.list} key={(_, i) => i} {onPick} {onHover} divider={closeAt >= 0 ? { at: closeAt, text: CLOSE_DIVIDER } : null}>
        {#snippet row(r)}
          <span class="where">{r.where}</span>
          <span class="snip">{#each r.result.runs as run, k (k)}{#if run.mark}<mark>{run.text}</mark>{:else}{run.text}{/if}{/each}</span>
        {/snippet}
        {#snippet aside()}<a class="as-page" href={pageHref(search)} title="The results as a page (⌃⌘A: in a new tab)">Open as a page (⌃⌘A)</a>{/snippet}
      </ResultList>
    {/if}
  </div>
</details>

<style>
  .page-search { flex: 0 0 100%; min-width: 0; font-family: var(--sans); font-size: 0.85em; }
  .page-search > summary { color: var(--bar-link); cursor: pointer; width: fit-content; }
  .page-search > summary:hover { color: var(--bar-ink); }
  .page-search-body { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
  .page-search-body select {
    min-height: var(--masthead-control-h);
    font-family: var(--sans);
    font-size: 1em;
    border: 1px solid var(--rule);
    border-radius: 4px;
    padding: 5px 7px;
    color: var(--ink);
    background: var(--card-bg);
    width: auto;
    max-width: 100%;
  }
  .page-search-body select:focus { outline: none; border-color: var(--accent); }
  /* min-width:0 lets the input shrink beside the select rather than hold
     its intrinsic width and wrap to a line of its own */
  .search-input {
    flex: 1 1 10em; min-width: 0; margin: 0;
    min-height: var(--masthead-control-h);
    box-sizing: border-box;
    padding: 8px 12px;
    font-family: var(--sans);
    font-size: 0.95em;
    color: var(--ink);
    background: var(--aside-bg);
    border: 1px solid var(--rule);
    border-radius: 5px;
  }
  .search-input:focus { outline: none; border-color: var(--accent); }
  .page-search :global(.search-results > li) { display: block; padding: 8px var(--head-gutter); font-size: 0.85em; }
  .where { display: block; font-family: var(--sans); font-variant-numeric: tabular-nums; color: var(--accent); margin-bottom: 2px; }
  .snip { color: var(--muted); }
  mark { background: var(--glow); color: inherit; }
  .as-page { float: right; font-style: normal; color: var(--accent); }
</style>
