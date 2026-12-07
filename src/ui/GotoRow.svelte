<!-- A run of native selects, the browser owning each open list. A level with
     no preselect leads with a disabled placeholder, which under terminal
     navigation is SAFETY: a rebuilt select preselecting a real value would
     navigate on the first closed-select arrow-press. A sentinel is the
     pickable "← the thing itself" row, value "". Groups are minted on first
     use, so the ungrouped rows above keep their place. -->
<script lang="ts">
  import { rowGroups, isPicked, type Level } from "./gotoRowModel.ts";
  import { titleRuns, noTitle, type TitleBox } from "./titleBoxModel.ts";
  import { listKey } from "./pickKeys.ts";
  import { publish } from "../published.ts";
  let { goto, onToggle, onPick, onTitle }: {
    goto: { open: boolean; levels: Level[]; title: TitleBox | null };
    onToggle: (open: boolean) => void;
    onPick: (level: number, value: string, ns?: string) => void;
    onTitle: { onQuery: (q: string) => void; onWalk: (dir: 1 | -1) => void; onEnter: () => void; onPick: (i: number) => void; onHover: (i: number) => void };
  } = $props();
  let body: HTMLElement | undefined = $state();
  let titleInput: HTMLInputElement | undefined = $state();
  export function focusFirst(): void { (titleInput ?? body?.querySelector("select"))?.focus(); }
  const box = $derived(goto.title);
  const none = $derived(box ? noTitle(box) : "");
  /* the first twenty titles only: a letter under a thousand-title author
     would rewrite the root's attribute at every keystroke */
  $effect(() => { publish("titleBox", box ? { under: box.label, query: box.query, rows: box.rows.length, titles: box.rows.slice(0, 20).map((r) => r.title), active: box.active, none } : null); });
  const hits: HTMLElement[] = $state([]);
  /* the keys' walk scrolls the active row into view; the pointer's does
     not, or a half-cut row scrolls out from under it */
  let byPointer = false;
  $effect(() => {
    const at = box?.active ?? -1;
    if (byPointer) { byPointer = false; return; }
    if (at >= 0) hits[at]?.scrollIntoView({ block: "nearest" });
  });
  const titleKey = (e: KeyboardEvent): void => {
    const k = listKey(e);
    if (k === null) return;
    e.preventDefault();
    if (k === "enter") onTitle.onEnter(); else onTitle.onWalk(k as 1 | -1);
  };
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
        bind:this={titleInput} value={box.query} oninput={(e) => onTitle.onQuery(e.currentTarget.value)} onkeydown={titleKey}>
    {/if}
  </span>
  {#if box && box.query.trim()}
    <ul class="title-results">
      {#if none}<li class="empty">{none}</li>{/if}
      {#each box.rows as r, i (r.key)}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <li class="hit" bind:this={hits[i]} class:active={i === box.active} onmousemove={() => { if (i !== box.active) { byPointer = true; onTitle.onHover(i); } }} onclick={() => onTitle.onPick(i)}>
          <span class="title">{#each titleRuns(r.title, box.query) as run, k (k)}{#if run.mark}<mark>{run.text}</mark>{:else}{run.text}{/if}{/each}</span>
          {#if r.where}<span class="where">{r.where}</span>{/if}
        </li>
      {/each}
    </ul>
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
  /* hung below the whole bar, out of flow, its height the window less the
     bar: a long answer never grows the sticky bar */
  .title-results {
    list-style: none; margin: 0; padding: 0;
    position: absolute;
    top: calc(100% + var(--alert-area-h, 0px) + 2px);
    left: 0;
    right: 0;
    max-height: calc(100vh - 100% - var(--alert-area-h, 0px) - 8px);
    overflow-y: auto;
    background: var(--card-bg);
    border-bottom: 1px solid var(--rule);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  }
  .title-results li {
    display: flex; gap: 0.8em; align-items: baseline;
    padding: 7px var(--head-gutter);
    border-top: 1px solid var(--rule);
    cursor: pointer;
  }
  .title-results li:first-child { border-top: none; }
  .title-results li.active { background: var(--aside-bg); box-shadow: inset 3px 0 0 var(--accent); }
  .title-results .title { color: var(--ink); }
  .title-results .where { color: var(--muted); font-size: 0.92em; }
  .title-results mark { background: var(--glow); color: inherit; }
  .title-results .empty { color: var(--muted); font-style: italic; cursor: default; }
</style>
