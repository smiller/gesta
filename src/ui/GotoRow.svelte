<!-- A run of native selects, the browser owning each open list. A level with
     no preselect leads with a disabled placeholder, which under terminal
     navigation is SAFETY: a rebuilt select preselecting a real value would
     navigate on the first closed-select arrow-press. A sentinel is the
     pickable "← the thing itself" row, value "". Groups are minted on first
     use, so the ungrouped rows above keep their place. -->
<script lang="ts">
  import { rowGroups, isPicked, type Level } from "./gotoRowModel.ts";
  import { markedRuns } from "./wordLeads.ts";
  import { noTitle, titleBoxShown, type TitleBox } from "./titleBoxModel.ts";
  import { resultKey } from "./pickKeys.ts";
  import ResultList from "./ResultList.svelte";
  import { countLine } from "./resultCount.ts";
  import { publish } from "../published.ts";
  let { goto, onToggle, onPick, onTitle }: {
    goto: { open: boolean; levels: Level[]; title: TitleBox | null };
    onToggle: (open: boolean) => void;
    onPick: (level: number, value: string, ns?: string) => void;
    onTitle: { onQuery: (q: string) => void; onWalk: (dir: 1 | -1) => void; onEnter: () => void; onPick: (i: number) => void; onHover: (i: number) => void };
  } = $props();
  let body: HTMLElement | undefined = $state();
  let titleInput: HTMLInputElement | undefined = $state();
  export function focus(): void { (titleInput ?? body?.querySelector("select"))?.focus(); }
  const box = $derived(goto.title);
  const none = $derived(box ? noTitle(box) : "");
  $effect(() => { publish("titleBox", titleBoxShown(box)); });
  const pick = (l: Level, e: Event): void => {
    const s = e.currentTarget as HTMLSelectElement;
    const o = s.options[s.selectedIndex];
    if (!o || o.disabled) return;
    onPick(l.level, o.value, o.dataset.ns);
  };
</script>

<details class="page-goto" open={goto.open} ontoggle={(e) => onToggle((e.currentTarget as HTMLDetailsElement).open)}>
  <summary>Go to</summary>
  <span class="page-goto-body" bind:this={body}>
    {#each goto.levels as l (l.level)}
      <select aria-label={l.aria} data-level={l.level} onchange={(e) => pick(l, e)}>
        {#if l.value === null}<option value="" disabled selected>— go to —</option>{/if}
        {#if l.sentinel !== null}<option value="" selected={l.value === ""}>{l.sentinel}</option>{/if}
        {#each rowGroups(l.rows) as g (g.at)}
          {#if g.group}<optgroup label={g.group}>{#each g.rows as r (r.v)}<option value={r.v} data-ns={r.ns} selected={isPicked(l, r)}>{r.label}</option>{/each}</optgroup>
          {:else}{#each g.rows as r (r.v)}<option value={r.v} data-ns={r.ns} selected={isPicked(l, r)}>{r.label}</option>{/each}{/if}
        {/each}
      </select>
    {/each}
    {#if box}
      <input type="search" class="title-input" aria-label="Title" autocomplete="off" placeholder={"Title under " + box.label + "…"}
        bind:this={titleInput} value={box.query} oninput={(e) => onTitle.onQuery(e.currentTarget.value)} onkeydown={(e) => resultKey(e, { walk: onTitle.onWalk, enter: onTitle.onEnter })}>
    {/if}
  </span>
  {#if box && box.query.trim()}
    <ResultList name="title-results" rows={box.rows} key={(r) => r.key} active={box.active} head={countLine(box.rows.length)} empty={none} onPick={onTitle.onPick} onHover={onTitle.onHover}>
      {#snippet row(r)}
        <span class="title">{#each markedRuns(r.title, box.query) as run, k (k)}{#if run.mark}<mark>{run.text}</mark>{:else}{run.text}{/if}{/each}</span>
        {#if r.where}<span class="where">{r.where}</span>{/if}
      {/snippet}
    </ResultList>
  {/if}
</details>

<style>
  .page-goto { flex: 0 0 100%; min-width: 0; font-family: var(--sans); font-size: 0.85em; }
  .page-goto > summary { color: var(--bar-link); cursor: pointer; width: fit-content; }
  .page-goto > summary:hover { color: var(--bar-ink); }
  .page-goto-body { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
  /* a select sizes its resting box to its widest option, capped at the
     row so one long title never scrolls the sticky bar sideways */
  .page-goto-body select {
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
  .page-goto-body select:focus { outline: none; border-color: var(--accent); }
  .title-input {
    flex: 1 1 14em; min-width: 0; margin: 0;
    min-height: var(--masthead-control-h);
    box-sizing: border-box;
    padding: 5px 10px;
    font-family: var(--sans);
    font-size: 1em;
    color: var(--ink);
    background: var(--aside-bg);
    border: 1px solid var(--rule);
    border-radius: 5px;
  }
  .title-input:focus { outline: none; border-color: var(--accent); }
  .page-goto :global(.title-results > li) { display: flex; gap: 0.8em; align-items: baseline; padding: 7px var(--head-gutter); }
  .title { color: var(--ink); }
  .where { color: var(--muted); font-size: 0.92em; }
  mark { background: var(--glow); color: inherit; }
</style>
