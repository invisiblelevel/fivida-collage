<script lang="ts">
  import { onMount } from 'svelte';
  import { Copy, Download, Film, X } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { makeStaticBlob, saveGif, saveStatic } from '$lib/render/exportActions.js';
  import { copyBlob, openPath } from '$lib/platform.js';
  import Segmented from './ui/Segmented.svelte';

  const app = getAppState();
  const tr = $derived((key: string, params?: Record<string, string | number>) => t(app.locale, key, params));

  type Format = 'png' | 'jpeg' | 'webp' | 'gif';
  let format = $state<Format>('png');
  let size = $state(2048);
  let quality = $state(0.92);
  let gifWidth = $state(768);
  let busy = $state(false);
  let progress = $state(0);
  let error = $state('');
  let controller: AbortController | null = null;

  const hasGif = $derived(app.animatedGifCount > 0);
  const sizes = [1080, 2048, 4096];
  const gifSizes = [512, 768, 1024];
  const gifFrames = $derived(Math.max(2, Math.round((app.gifOptions.durationMs / 1000) * app.gifOptions.fps)));

  const dimensions = $derived(
    format === 'gif'
      ? { w: gifWidth, h: Math.max(1, Math.round(gifWidth / app.currentAspect)) }
      : { w: size, h: Math.max(1, Math.round(size / app.currentAspect)) },
  );

  const formatOptions = $derived([
    { value: 'png', label: tr('export.png') },
    { value: 'jpeg', label: tr('export.jpeg') },
    { value: 'webp', label: tr('export.webp') },
    ...(hasGif ? [{ value: 'gif', label: tr('export.gif') }] : []),
  ]);

  onMount(() => {
    const preferred = app.exportPreferred;
    format = preferred === 'gif' && !hasGif ? 'png' : preferred;
    if (format === 'gif') gifWidth = app.gifOptions.width;
    if (!sizes.includes(app.collage.outputWidth)) size = 2048;
    else size = app.collage.outputWidth;
    gifWidth = app.gifOptions.width;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function close() {
    if (busy) return;
    app.showExport = false;
  }

  function mimeFor(value: Format): string {
    if (value === 'jpeg') return 'image/jpeg';
    if (value === 'webp') return 'image/webp';
    return 'image/png';
  }

  function extensionFor(value: Format): string {
    if (value === 'jpeg') return 'jpg';
    return value;
  }

  async function save() {
    if (busy) return;
    error = '';
    busy = true;
    progress = 0;
    controller = new AbortController();
    try {
      if (format === 'gif') {
        const result = await saveGif(app, {
          width: gifWidth,
          fps: app.gifOptions.fps,
          durationMs: app.gifOptions.durationMs,
          signal: controller.signal,
          onProgress: (value) => { progress = value; },
        });
        if (result) {
          app.toast(tr('export.saved', { path: result.path || result.name }), 'success', tr('export.openFolder'), () => openPath(folderOf(result.path)));
          app.showExport = false;
        }
      } else {
        const result = await saveStatic(app, {
          width: size,
          mime: mimeFor(format),
          quality,
          extension: extensionFor(format),
        });
        if (result) {
          app.toast(tr('export.saved', { path: result.path || result.name }), 'success', tr('export.openFolder'), () => openPath(folderOf(result.path)));
          app.showExport = false;
        }
      }
    } catch (err) {
      if ((err as Error)?.message !== 'aborted') {
        error = format === 'gif'
          ? tr('errors.gifFailed', { message: String(err) })
          : tr('errors.exportFailed', { message: String(err) });
      }
    } finally {
      busy = false;
      controller = null;
    }
  }

  async function copy() {
    if (busy) return;
    busy = true;
    error = '';
    try {
      const blob = await makeStaticBlob(app, format === 'gif' ? gifWidth : size, 'image/png', 1);
      const ok = await copyBlob(blob);
      if (ok) {
        app.toast(tr('export.copied'), 'success');
        app.showExport = false;
      } else error = tr('export.copyFailed');
    } catch (err) {
      error = tr('errors.exportFailed', { message: String(err) });
    } finally {
      busy = false;
    }
  }

  function cancel() {
    controller?.abort();
    close();
  }

  function folderOf(path: string): string {
    if (!path) return '';
    const index = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'));
    return index > 0 ? path.slice(0, index) : path;
  }

  function onBackdrop(event: MouseEvent) {
    if (event.target === event.currentTarget) close();
  }
</script>

<div class="backdrop" role="presentation" onclick={onBackdrop}>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="export-title">
    <header>
      <div>
        <h2 id="export-title">{tr('export.title')}</h2>
        <span class="sub">{tr('export.dimensions', { w: dimensions.w, h: dimensions.h })}</span>
      </div>
      <button class="close" onclick={close} disabled={busy}><X size={16} /></button>
    </header>

    <div class="body">
      <section>
        <div class="label">{tr('export.format')}</div>
        <Segmented value={format} options={formatOptions} accent onselect={(value) => (format = value as Format)} />
      </section>

      {#if format === 'gif'}
        <section>
          <div class="label">{tr('export.size')}</div>
          <Segmented
            value={String(gifWidth)}
            options={gifSizes.map((value) => ({ value: String(value), label: String(value) }))}
            onselect={(value) => (gifWidth = Number(value))}
          />
          <div class="meta-row">
            <span>{tr('export.frames', { n: gifFrames })}</span>
            <span>{tr('export.fps', { n: app.gifOptions.fps })}</span>
            <span>{tr('gif.seconds', { n: (app.gifOptions.durationMs / 1000).toFixed(1) })}</span>
          </div>
          <p class="hint">{tr('export.gifHint')}</p>
        </section>
      {:else}
        <section>
          <div class="label">{tr('export.size')}</div>
          <Segmented
            value={String(size)}
            options={sizes.map((value) => ({ value: String(value), label: `${value}` }))}
            onselect={(value) => (size = Number(value))}
          />
        </section>
        {#if format === 'jpeg' || format === 'webp'}
          <section>
            <div class="label-row"><span class="label">{tr('export.quality')}</span><span class="value">{Math.round(quality * 100)}%</span></div>
            <input type="range" min="0.5" max="1" step="0.02" bind:value={quality} />
          </section>
        {/if}
        {#if format === 'jpeg' && app.collage.background.type === 'transparent'}
          <p class="hint">{tr('export.transparentJpeg')}</p>
        {/if}
      {/if}

      {#if error}
        <p class="error">{error}</p>
      {/if}

      {#if busy}
        <div class="progress">
          <div class="progress-bar"><div style="width:{Math.round(progress * 100)}%"></div></div>
          <span>{format === 'gif' ? tr('export.progress', { current: Math.round(progress * gifFrames), total: gifFrames }) : tr('export.exporting')}</span>
        </div>
      {/if}
    </div>

    <footer>
      <button class="cancel" onclick={cancel} disabled={busy}>{tr('export.cancel')}</button>
      <button class="copy" onclick={copy} disabled={busy}><Copy size={14} />{tr('export.copy')}</button>
      <button class="save" onclick={save} disabled={busy}>
        {#if format === 'gif'}<Film size={14} />{:else}<Download size={14} />{/if}
        {busy ? tr('export.exporting') : tr('export.save')}
      </button>
    </footer>
  </div>
</div>

<style>
  .backdrop {
    position: fixed; inset: 0; z-index: 1000;
    display: flex; align-items: center; justify-content: center; padding: 20px;
    background: rgba(0, 0, 0, 0.62); backdrop-filter: blur(4px);
    animation: fade-in 0.15s ease;
  }
  .modal {
    width: 100%; max-width: 480px;
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 12px; box-shadow: var(--shadow-lg);
    animation: pop-in 0.16s ease;
    overflow: hidden;
  }
  header { display: flex; align-items: flex-start; justify-content: space-between; padding: 18px 18px 14px; border-bottom: 1px solid var(--border); }
  h2 { font-size: 15px; font-weight: 600; letter-spacing: -0.2px; }
  .sub { display: block; margin-top: 4px; font-size: 10px; color: var(--text-4); font-variant-numeric: tabular-nums; }
  .close { width: 27px; height: 27px; border-radius: 5px; display: grid; place-items: center; color: var(--text-3); }
  .close:hover:not(:disabled) { background: var(--surface); color: var(--text); }
  .body { padding: 16px 18px 18px; display: flex; flex-direction: column; gap: 16px; }
  section { display: flex; flex-direction: column; gap: 8px; }
  .label-row { display: flex; justify-content: space-between; align-items: center; }
  .label { font-size: 9px; font-weight: 600; letter-spacing: 1.1px; text-transform: uppercase; color: var(--text-4); }
  .value { font-size: 10px; font-weight: 600; color: var(--text-3); font-variant-numeric: tabular-nums; }
  .meta-row { display: flex; align-items: center; gap: 10px; font-size: 9.5px; color: var(--text-4); }
  .hint { font-size: 9.5px; line-height: 1.45; color: var(--text-4); }
  .error { padding: 8px 10px; border-radius: 5px; background: color-mix(in srgb, var(--red) 12%, transparent); color: var(--red); font-size: 9.5px; line-height: 1.4; }
  .progress { display: flex; flex-direction: column; gap: 6px; }
  .progress-bar { height: 4px; border-radius: 2px; background: var(--surface-2); overflow: hidden; }
  .progress-bar div { height: 100%; background: var(--accent); transition: width 0.12s; }
  .progress span { font-size: 9px; color: var(--text-4); }
  footer { display: flex; align-items: center; justify-content: flex-end; gap: 7px; padding: 12px 18px; border-top: 1px solid var(--border); background: var(--surface); }
  footer button { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 7px; font-size: 10.5px; font-weight: 500; }
  .cancel { color: var(--text-3); }
  .cancel:hover:not(:disabled) { color: var(--text); background: var(--surface-2); }
  .copy { color: var(--text-2); border: 1px solid var(--border); }
  .copy:hover:not(:disabled) { border-color: var(--accent-line); color: var(--accent); }
  .save { background: var(--accent); color: #1b0d08; font-weight: 600; min-width: 120px; justify-content: center; }
  .save:hover:not(:disabled) { background: var(--accent-hover); }
</style>
