<script lang="ts">
  import { onMount } from 'svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';

  const app = getAppState();
  const state = $derived(app.confirmState);

  function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') app.closeConfirm();
  }
  onMount(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
</script>

{#if state}
  <div class="backdrop" role="presentation" onclick={() => app.closeConfirm()}>
    <div class="modal" role="alertdialog" aria-modal="true" tabindex="-1" onkeydown={(event) => { if (event.key === 'Escape') app.closeConfirm(); }} onclick={(event) => event.stopPropagation()}>
      <h2>{state.title}</h2>
      <p>{state.message}</p>
      <div class="actions">
        <button class="cancel" onclick={() => app.closeConfirm()}>{state.cancelLabel}</button>
        {#if state.secondaryLabel}
          <button class="secondary" onclick={() => { const action = state?.onSecondary; app.closeConfirm(); action?.(); }}>{state.secondaryLabel}</button>
        {/if}
        <button class="confirm" class:danger={state.danger} onclick={() => app.runConfirm()}>{state.confirmLabel}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop { position: fixed; inset: 0; z-index: 1300; padding: 20px; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.65); backdrop-filter: blur(4px); animation: fade-in 0.15s ease; }
  .modal { width: 100%; max-width: 380px; padding: 22px; border-radius: 12px; background: var(--panel); border: 1px solid var(--border); box-shadow: var(--shadow-lg); animation: pop-in 0.16s ease; }
  h2 { font-size: 15px; font-weight: 600; }
  p { margin-top: 8px; font-size: 11px; line-height: 1.5; color: var(--text-3); }
  .actions { display: flex; justify-content: flex-end; gap: 7px; margin-top: 20px; }
  button { height: 32px; padding: 0 13px; border-radius: 6px; font-size: 10.5px; font-weight: 500; }
  .cancel { color: var(--text-3); }
  .cancel:hover { background: var(--surface); color: var(--text); }
  .secondary { color: var(--red); }
  .secondary:hover { background: color-mix(in srgb, var(--red) 12%, transparent); }
  .confirm { background: var(--accent); color: #1b0d08; font-weight: 600; }
  .confirm:hover { background: var(--accent-hover); }
  .confirm.danger { background: var(--red); color: #fff; }
</style>
