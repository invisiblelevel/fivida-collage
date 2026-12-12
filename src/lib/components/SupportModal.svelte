<script lang="ts">
  import { onMount } from 'svelte';
  import { Check, Copy, Heart, Star, X } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { openExternal } from '$lib/platform.js';

  const app = getAppState();
  const tr = $derived((key: string) => t(app.locale, key));

  const BTC = 'bc1q2ka70s4vtmrskandqj8l4d6n3kdxyxa7kf3wf7';
  const USDT = 'TUjY9p6oxKmeCQwNZwMfHqHdXuabaHpgT7';
  let copied = $state<string | null>(null);

  function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') app.closeSupport();
  }
  onMount(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  async function copy(text: string, which: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      area.remove();
    }
    copied = which;
    setTimeout(() => { if (copied === which) copied = null; }, 1600);
  }
</script>

<div class="backdrop" role="presentation" onclick={() => app.closeSupport()}>
  <div class="modal" role="dialog" aria-modal="true" tabindex="-1" onkeydown={(event) => { if (event.key === 'Escape') app.closeSupport(); }} onclick={(event) => event.stopPropagation()}>
    <button class="close" onclick={() => app.closeSupport()}><X size={16} /></button>
    <div class="icon"><Heart size={18} /></div>
    <h2>{tr('support.title')}</h2>
    <p class="subtitle">{tr('support.subtitle')}</p>

    <div class="wallet">
      <span class="wallet-name">BTC</span>
      <div class="wallet-row">
        <code>{BTC}</code>
        <button class="copy" onclick={() => copy(BTC, 'btc')}>
          {#if copied === 'btc'}<Check size={12} />{tr('support.copied')}{:else}<Copy size={12} />{tr('support.copy')}{/if}
        </button>
      </div>
    </div>

    <div class="wallet">
      <span class="wallet-name">USDT · TRC-20</span>
      <div class="wallet-row">
        <code>{USDT}</code>
        <button class="copy" onclick={() => copy(USDT, 'usdt')}>
          {#if copied === 'usdt'}<Check size={12} />{tr('support.copied')}{:else}<Copy size={12} />{tr('support.copy')}{/if}
        </button>
      </div>
    </div>

    <button class="star" onclick={() => openExternal('https://github.com/invisiblelevel/fivida-collage')}>
      <Star size={14} />{tr('about.star')}
    </button>

    <p class="thanks">{tr('support.thanks')}</p>
  </div>
</div>

<style>
  .backdrop { position: fixed; inset: 0; z-index: 1200; padding: 20px; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.66); backdrop-filter: blur(4px); animation: fade-in 0.15s ease; }
  .modal { position: relative; width: 100%; max-width: 460px; padding: 24px; border-radius: 12px; background: var(--panel); border: 1px solid var(--border); box-shadow: var(--shadow-lg); animation: pop-in 0.16s ease; }
  .close { position: absolute; top: 12px; right: 12px; width: 27px; height: 27px; border-radius: 5px; display: grid; place-items: center; color: var(--text-3); }
  .close:hover { background: var(--surface); color: var(--text); }
  .icon { width: 36px; height: 36px; border-radius: 9px; display: grid; place-items: center; background: var(--accent-soft); color: var(--accent); margin-bottom: 12px; }
  h2 { font-size: 16px; font-weight: 600; }
  .subtitle { margin: 4px 0 18px; font-size: 10px; color: var(--text-4); }
  .wallet { margin-bottom: 13px; }
  .wallet-name { display: block; margin-bottom: 5px; font-size: 9px; font-weight: 600; letter-spacing: 0.5px; color: var(--text-3); }
  .wallet-row { display: flex; gap: 6px; }
  code { flex: 1; min-width: 0; padding: 9px 10px; border-radius: 6px; background: var(--bg); border: 1px solid var(--border); font-family: ui-monospace, Consolas, monospace; font-size: 9.5px; color: var(--text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; user-select: text; }
  .copy { display: flex; align-items: center; gap: 4px; padding: 0 9px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border); color: var(--text-2); font-size: 9px; flex-shrink: 0; }
  .copy:hover { border-color: var(--accent-line); color: var(--accent); }
  .star { width: 100%; height: 34px; display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 6px; border-radius: 7px; background: var(--accent); color: #1b0d08; font-size: 10.5px; font-weight: 600; }
  .star:hover { background: var(--accent-hover); }
  .thanks { margin-top: 15px; text-align: center; font-size: 9px; color: var(--text-4); }
</style>
