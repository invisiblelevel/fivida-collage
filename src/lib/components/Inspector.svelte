<script lang="ts">
  import { Film, Image, LayoutGrid, SlidersHorizontal, Type } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import LayoutPanel from './panels/LayoutPanel.svelte';
  import StylePanel from './panels/StylePanel.svelte';
  import BackgroundPanel from './panels/BackgroundPanel.svelte';
  import GifPanel from './panels/GifPanel.svelte';
  import ElementsPanel from './panels/ElementsPanel.svelte';

  const app = getAppState();
  const tr = $derived((key: string) => t(app.locale, key));

  const tabs = [
    { id: 'layout' as const, label: 'sections.layout', icon: LayoutGrid },
    { id: 'style' as const, label: 'sections.style', icon: SlidersHorizontal },
    { id: 'background' as const, label: 'sections.background', icon: Image },
    { id: 'gif' as const, label: 'sections.gif', icon: Film },
    { id: 'elements' as const, label: 'sections.elements', icon: Type },
  ];
</script>

<aside class="inspector">
  <nav class="tabs" aria-label="Panels">
    {#each tabs as tab}
      <button
        class="tab"
        class:active={app.activeSection === tab.id}
        onclick={() => app.setSection(tab.id)}
        title={tr(tab.label)}
      >
        <tab.icon size={14} />
        <span>{tr(tab.label)}</span>
        {#if tab.id === 'gif'}<i class="dot"></i>{/if}
      </button>
    {/each}
  </nav>
  <div class="body">
    {#if app.activeSection === 'layout'}
      <LayoutPanel />
    {:else if app.activeSection === 'style'}
      <StylePanel />
    {:else if app.activeSection === 'background'}
      <BackgroundPanel />
    {:else if app.activeSection === 'gif'}
      <GifPanel />
    {:else}
      <ElementsPanel />
    {/if}
  </div>
</aside>

<style>
  .inspector {
    width: 320px;
    flex-shrink: 0;
    min-height: 0;
    background: var(--panel);
    border-left: 1px solid var(--border);
    display: flex;
    flex-direction: column;
  }
  .tabs {
    height: 50px;
    flex-shrink: 0;
    display: flex;
    gap: 2px;
    padding: 0 8px;
    border-bottom: 1px solid var(--border);
  }
  .tab {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    position: relative;
    color: var(--text-3);
    font-size: 10px;
    font-weight: 500;
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    white-space: nowrap;
    transition: color 0.15s, border-color 0.15s;
  }
  .tab:hover { color: var(--text-2); }
  .tab.active { color: var(--text); border-bottom-color: var(--accent); }
  .tab.active :global(svg) { color: var(--accent); }
  .dot {
    position: absolute; top: 13px; right: 5px;
    width: 4px; height: 4px; border-radius: 50%; background: var(--accent);
  }
  .body { flex: 1; min-height: 0; overflow-y: auto; padding: 15px 15px 18px; }
  @media (max-width: 1100px) {
    .inspector { width: 300px; }
    .tab span { display: none; }
    .tab :global(svg) { width: 16px; height: 16px; }
  }
  @media (max-width: 900px) {
    .inspector { width: 284px; }
  }
  @media (max-width: 760px) {
    .inspector { width: 100%; max-width: 100%; }
    .tabs { height: 44px; padding: 0 4px; }
    .tab :global(svg) { width: 18px; height: 18px; }
    .body { padding: 12px 12px 18px; }
  }
</style>
