<!-- An overlay panel, not a route: entries keep sole ownership of the hash. -->
<script lang="ts">
  import text from "./help.html?raw";
  import { withLinks } from "./helpLinks.ts";
  const page = withLinks(text);
  let { open, onEscape }: { open: boolean; onEscape: () => void } = $props();
  let panel: HTMLElement | undefined = $state();
  $effect(() => {
    if (!open || !panel) return;
    panel.focus({ preventScroll: true });
    /* the browser keeps a hidden panel's scroll (pin: help › the help opened again) */
    panel.scrollTop = 0;
  });
  const toSection = (e: MouseEvent): void => {
    const at = (e.target as Element).closest<HTMLElement>("[data-section]")?.dataset.section;
    if (at === undefined || !panel) return;
    if (at === "top") panel.scrollTop = 0;
    else panel.scrollTop += panel.querySelectorAll("h2")[+at].getBoundingClientRect().top - panel.getBoundingClientRect().top;
    /* or the keys stay on a link scrolled out of sight (pin: help › Blocks clicked in its contents) */
    panel.focus({ preventScroll: true });
  };
</script>

<!-- the panel holds focus itself, so the arrows scroll it and not the entry
     (pin: help › the down arrow over the help) -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_to_interactive_role, a11y_no_noninteractive_element_interactions -->
<section class="helppanel" tabindex="-1" role="dialog" aria-label="Help" bind:this={panel} onclick={toSection} onkeydown={(e) => { if (e.key === "Escape") onEscape(); }} hidden={!open}>{@html page}</section>

<style>
  .helppanel {
    position: fixed;
    z-index: 80;
    top: calc(var(--alert-area-bottom, var(--masthead-h)) + 20px);
    left: 50%;
    transform: translateX(-50%);
    width: min(680px, calc(100% - 28px));
    max-height: calc(100vh - var(--alert-area-bottom, var(--masthead-h)) - 52px);
    overflow: auto;
    overscroll-behavior: contain;
    background: var(--card-bg);
    border: 1px solid var(--rule);
    border-radius: 6px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
    padding: 6px 28px 22px;
    font-family: var(--serif);
    color: var(--ink);
  }
  .helppanel:focus { outline: none; }
  .helppanel[hidden] { display: none; }
  .helppanel :global(h1) { font-size: 1.6em; margin: 0.6em 0 0; }
  .helppanel :global(.help-links) { margin: 0.5em 0 0; font-size: 0.85em; line-height: 1.7; }
  .helppanel :global(.help-links button) { font: inherit; color: var(--accent); background: none; border: 0; padding: 0; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
  .helppanel :global(h2) { font-size: 1.25em; margin: 0.9em 0 0.1em; }
  .helppanel :global(h3) { font-family: var(--sans); font-size: 0.75em; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent); margin: 1.5em 0 0.4em; }
  .helppanel :global(ul) { margin: 0; padding-left: 1.2em; }
  .helppanel :global(li) { margin: 0.35em 0; font-size: 0.85em; }
  .helppanel :global(li::marker) { color: var(--accent); }
  .helppanel :global(table) { border-collapse: collapse; margin: 0.4em 0; font-size: 0.85em; }
  .helppanel :global(th), .helppanel :global(td) { border: 1px solid var(--rule); padding: 0.25em 0.7em; text-align: left; vertical-align: top; }
  .helppanel :global(th) { font-weight: 600; background: var(--aside-bg); }
  .helppanel :global(code) { font-family: var(--mono); font-size: 0.85em; background: var(--aside-bg); border: 1px solid var(--rule); border-radius: 3px; padding: 0.05em 0.3em; }
</style>
