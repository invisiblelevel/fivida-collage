<script lang="ts">
  import { onMount } from 'svelte';
  import { Heart, Lock, Star, X } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { APP_VERSION } from '$lib/version.js';
  import { openExternal } from '$lib/platform.js';

  const app = getAppState();
  const tr = $derived((key: string, params?: Record<string, string | number>) => t(app.locale, key, params));

  function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') app.closeAbout();
  }
  onMount(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
</script>

<div class="backdrop" role="presentation" onclick={() => app.closeAbout()}>
  <div class="modal" role="dialog" aria-modal="true" tabindex="-1" onkeydown={(event) => { if (event.key === 'Escape') app.closeAbout(); }} aria-labelledby="about-title" onclick={(event) => event.stopPropagation()}>
    <button class="close" onclick={() => app.closeAbout()}><X size={16} /></button>

    <div class="brand">
      <div class="logo"><i></i><i></i><i></i><i></i></div>
      <div>
        <h1 id="about-title">{tr('app.name')}</h1>
        <span class="version">{tr('about.version', { v: APP_VERSION })}</span>
      </div>
    </div>

    <p class="description">{tr('about.description')}</p>

    <div class="privacy">
      <span class="privacy-icon"><Lock size={15} /></span>
      <div>
        <strong>{tr('about.privacyTitle')}</strong>
        <p>{tr('about.privacy')}</p>
      </div>
    </div>

    <div class="actions">
      <button class="action primary" onclick={() => app.openSupport()}><Heart size={14} />{tr('about.support')}</button>
      <button class="action" onclick={() => openExternal('https://github.com/invisiblelevel/fivida-collage')}><Star size={14} />{tr('about.star')}</button>
    </div>

    <div class="footer">
      <button class="link" onclick={() => openExternal('https://github.com/invisiblelevel/fivida-collage')}>GitHub</button>
      <span>{tr('about.license')}</span>
      <span>{tr('about.copyright')}</span>
    </div>
  </div>
</div>

<style>
  .backdrop {
    position: fixed; inset: 0; z-index: 1100; padding: 20px;
    display: flex; align-items: center; justify-content: center;
    background: rgba(0, 0, 0, 0.64); backdrop-filter: blur(4px);
    animation: fade-in 0.15s ease;
  }
  .modal {
    position: relative; width: 100%; max-width: 460px;
    padding: 24px; border-radius: 12px;
    background: var(--panel); border: 1px solid var(--border);
    box-shadow: var(--shadow-lg); animation: pop-in 0.16s ease;
  }
  .close { position: absolute; top: 12px; right: 12px; width: 27px; height: 27px; border-radius: 5px; display: grid; place-items: center; color: var(--text-3); }
  .close:hover { background: var(--surface); color: var(--text); }
  .brand { display: flex; align-items: center; gap: 11px; margin-bottom: 15px; }
  .logo { width: 34px; height: 34px; border-radius: 9px; background: var(--surface-2); display: grid; grid-template-columns: 1fr 1fr; gap: 2px; padding: 7px; }
  .logo i { border-radius: 1.5px; background: var(--border-strong); }
  .logo i:first-child { background: var(--accent); }
  .logo i:last-child { background: #f2e4ca; }
  h1 { font-size: 17px; font-weight: 600; letter-spacing: -0.25px; }
  .version { display: block; margin-top: 2px; font-size: 10px; color: var(--text-4); font-variant-numeric: tabular-nums; }
  .description { font-size: 11.5px; line-height: 1.55; color: var(--text-2); }
  .privacy {
    display: flex; gap: 10px; margin-top: 16px; padding: 12px;
    border-radius: 8px; background: var(--surface); border: 1px solid var(--border-soft);
  }
  .privacy-icon { width: 28px; height: 28px; border-radius: 7px; display: grid; place-items: center; background: color-mix(in srgb, var(--green) 12%, transparent); color: var(--green); flex-shrink: 0; }
  .privacy strong { font-size: 11px; font-weight: 600; }
  .privacy p { margin-top: 3px; font-size: 9.5px; line-height: 1.5; color: var(--text-4); }
  .actions { display: flex; gap: 7px; margin-top: 16px; }
  .action { flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px; height: 33px; border-radius: 7px; border: 1px solid var(--border); color: var(--text-2); font-size: 10px; font-weight: 500; }
  .action:hover { border-color: var(--accent-line); color: var(--accent); background: var(--accent-soft); }
  .action.primary { background: var(--accent); border-color: var(--accent); color: #1b0d08; }
  .action.primary:hover { background: var(--accent-hover); color: #1b0d08; }
  .footer { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--border); font-size: 9px; color: var(--text-4); }
  .link { display: flex; align-items: center; gap: 4px; color: var(--text-3); font-size: 9px; }
  .link:hover { color: var(--accent); }
</style>
