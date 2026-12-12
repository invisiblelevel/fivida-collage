<script lang="ts">
  import { AlertTriangle, Check, Info, X } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';

  const app = getAppState();
</script>

<div class="toasts" aria-live="polite">
  {#each app.toasts as toast (toast.id)}
    <div class="toast {toast.type}">
      <span class="icon">
        {#if toast.type === 'success'}<Check size={13} />{:else if toast.type === 'error'}<AlertTriangle size={13} />{:else}<Info size={13} />{/if}
      </span>
      <span class="message">{toast.message}</span>
      {#if toast.actionLabel}
        <button class="action" onclick={() => { toast.action?.(); app.dismissToast(toast.id); }}>{toast.actionLabel}</button>
      {/if}
      <button class="close" onclick={() => app.dismissToast(toast.id)}><X size={12} /></button>
    </div>
  {/each}
</div>

<style>
  .toasts { position: fixed; right: 18px; bottom: 18px; z-index: 1500; display: flex; flex-direction: column; gap: 7px; pointer-events: none; }
  .toast {
    pointer-events: auto; max-width: 360px;
    display: flex; align-items: center; gap: 8px;
    padding: 9px 10px; border-radius: 8px;
    background: var(--panel); border: 1px solid var(--border);
    box-shadow: var(--shadow); animation: pop-in 0.16s ease;
    font-size: 10.5px; color: var(--text-2);
  }
  .icon { width: 21px; height: 21px; border-radius: 5px; display: grid; place-items: center; flex-shrink: 0; }
  .toast.success .icon { background: color-mix(in srgb, var(--green) 14%, transparent); color: var(--green); }
  .toast.error .icon { background: color-mix(in srgb, var(--red) 14%, transparent); color: var(--red); }
  .toast.info .icon { background: var(--accent-soft); color: var(--accent); }
  .message { flex: 1; min-width: 0; line-height: 1.4; word-break: break-word; }
  .action { flex-shrink: 0; color: var(--accent); font-size: 9.5px; font-weight: 600; padding: 3px 5px; border-radius: 4px; }
  .action:hover { background: var(--accent-soft); }
  .close { width: 20px; height: 20px; border-radius: 4px; display: grid; place-items: center; color: var(--text-4); flex-shrink: 0; }
  .close:hover { background: var(--surface); color: var(--text); }
</style>
