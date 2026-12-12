<script lang="ts">
  import { Film, Pause, Play, Plus, Sparkles } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { pickImageFiles } from '$lib/platform.js';
  import Segmented from '../ui/Segmented.svelte';
  import Slider from '../ui/Slider.svelte';

  const app = getAppState();
  const tr = $derived((key: string, params?: Record<string, string | number>) => t(app.locale, key, params));
  const gifEpoch = $derived(app.gifVersion);

  const errorText = $derived(
    app.gifError === 'unsupported' ? tr('gif.unsupported')
      : app.gifError === 'decode' ? tr('gif.decodeError')
        : app.gifError === 'limit' ? tr('gif.limit')
          : '',
  );

  async function addGifs() {
    try {
      const picked = await pickImageFiles('gif');
      if (!picked.length) return;
      app.addImages(picked.map((item) => app.makeImage(item.file, item.path, item.file.name)));
      await app.syncGifs();
      app.gifPlayback = true;
    } catch (error) {
      app.toast(String(error), 'error');
    }
  }

  function setDuration(value: number) {
    app.setGifOption('durationMs', value * 1000);
  }

  function exportGif() {
    app.exportPreferred = 'gif';
    app.showExport = true;
  }
</script>

<div class="panel" data-gif-epoch={gifEpoch}>
  <section class="hero">
    <div class="hero-icon"><Film size={18} /></div>
    <div class="hero-text">
      <div class="hero-title">{tr('gif.title')}<span class="beta">{tr('gif.beta')}</span></div>
      <p>{tr('gif.subtitle')}</p>
    </div>
  </section>

  <div class="status-row">
    <span class="status-count">{tr('gif.count', { n: app.animatedGifCount })}</span>
    <button class="add-btn" onclick={addGifs}><Plus size={14} />{tr('gif.add')}</button>
  </div>

  {#if app.collageImages.some((image) => image.isGif)}
    <div class="gif-list">
      {#each app.collageImages.filter((image) => image.isGif) as image}
        <div class="gif-thumb" title={image.name}>
          <img src={image.thumbUrl} alt={image.name} />
          <span class="gif-label">GIF</span>
          {#if app.gifSources.get(image.id)?.animated}
            <span class="frames">{tr('gif.frames', { n: app.gifSources.get(image.id)!.frameCount })}</span>
          {/if}
        </div>
      {/each}
    </div>
  {:else}
    <div class="empty-gif">
      <Sparkles size={18} />
      <span>{tr('gif.none')}</span>
    </div>
  {/if}

  {#if errorText}
    <p class="error">{errorText}</p>
  {/if}

  <section>
    <div class="section-label">{tr('gif.mode')}</div>
    <div class="preview-row">
      <button class="play-btn" class:playing={app.gifPlayback} onclick={() => (app.gifPlayback = !app.gifPlayback)}>
        {#if app.gifPlayback}<Pause size={13} />{tr('gif.pause')}{:else}<Play size={13} />{tr('gif.play')}{/if}
      </button>
      <span class="duration-readout">{tr('gif.seconds', { n: (app.gifOptions.durationMs / 1000).toFixed(1) })}</span>
    </div>
    <Slider
      label={tr('gif.duration')}
      value={app.gifOptions.durationMs / 1000}
      min={1}
      max={8}
      step={0.5}
      display={`${(app.gifOptions.durationMs / 1000).toFixed(1)} s`}
      oninput={(value) => setDuration(value)}
    />
    <div class="field-label">{tr('gif.fps')}</div>
    <Segmented
      value={String(app.gifOptions.fps)}
      options={[{ value: '10', label: '10' }, { value: '12', label: '12' }, { value: '15', label: '15' }]}
      onselect={(value) => app.setGifOption('fps', Number(value))}
    />
    <div class="field-label">{tr('gif.size')}</div>
    <Segmented
      value={String(app.gifOptions.width)}
      options={[{ value: '512', label: '512' }, { value: '768', label: '768' }, { value: '1024', label: '1024' }]}
      onselect={(value) => app.setGifOption('width', Number(value))}
    />
  </section>

  <button class="export-gif" disabled={app.animatedGifCount === 0} onclick={exportGif}>
    <Film size={15} />{tr('gif.export')}
  </button>

  <p class="hint">{tr('gif.quality')}</p>
  <p class="hint muted">{tr('gif.memory')} {tr('gif.staticMix')}</p>
</div>

<style>
  .panel { display: flex; flex-direction: column; gap: 16px; }
  section { display: flex; flex-direction: column; gap: 8px; }
  .hero { flex-direction: row; align-items: flex-start; gap: 10px; }
  .hero-icon {
    width: 34px; height: 34px; border-radius: 8px; flex-shrink: 0;
    display: grid; place-items: center; color: var(--accent);
    background: var(--accent-soft); border: 1px solid color-mix(in srgb, var(--accent) 25%, transparent);
  }
  .hero-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; }
  .beta {
    padding: 1px 4px; border-radius: 3px; border: 1px solid var(--accent-line);
    color: var(--accent); font-size: 7px; font-weight: 700; letter-spacing: 0.5px;
  }
  .hero-text p { margin-top: 4px; font-size: 9.5px; line-height: 1.45; color: var(--text-4); }
  .status-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .status-count { font-size: 10px; color: var(--text-3); }
  .add-btn {
    display: flex; align-items: center; gap: 5px; height: 27px; padding: 0 9px;
    border-radius: 5px; background: var(--surface); border: 1px solid var(--border);
    color: var(--text-2); font-size: 9.5px; font-weight: 500;
  }
  .add-btn:hover { border-color: var(--accent-line); color: var(--accent); background: var(--accent-soft); }
  .gif-list { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; }
  .gif-thumb { position: relative; aspect-ratio: 1; border-radius: 5px; overflow: hidden; border: 1px solid var(--border); background: var(--surface); }
  .gif-thumb img { width: 100%; height: 100%; object-fit: cover; }
  .gif-label { position: absolute; left: 3px; bottom: 3px; padding: 1px 3px; border-radius: 2px; background: rgba(0,0,0,0.7); color: #fff; font-size: 6.5px; font-weight: 700; }
  .frames { position: absolute; right: 3px; top: 3px; padding: 1px 3px; border-radius: 2px; background: rgba(0,0,0,0.7); color: #fff; font-size: 6.5px; font-variant-numeric: tabular-nums; }
  .empty-gif {
    display: flex; flex-direction: column; align-items: center; gap: 6px;
    padding: 14px 10px; border: 1px dashed var(--border); border-radius: 7px;
    color: var(--text-4); font-size: 9.5px; line-height: 1.4; text-align: center;
  }
  .empty-gif :global(svg) { color: var(--accent); }
  .error { font-size: 9.5px; line-height: 1.45; color: var(--amber); }
  .section-label { font-size: 9px; font-weight: 600; letter-spacing: 1.15px; text-transform: uppercase; color: var(--text-4); }
  .preview-row { display: flex; align-items: center; justify-content: space-between; }
  .play-btn {
    display: flex; align-items: center; gap: 5px; height: 25px; padding: 0 8px;
    border-radius: 5px; border: 1px solid var(--border); color: var(--text-3); font-size: 9px;
  }
  .play-btn:hover { color: var(--accent); border-color: var(--accent-line); }
  .play-btn.playing { color: var(--accent); background: var(--accent-soft); border-color: var(--accent-line); }
  .duration-readout { font-size: 9px; color: var(--text-4); font-variant-numeric: tabular-nums; }
  .field-label { margin-top: 4px; font-size: 9.5px; color: var(--text-4); }
  .export-gif {
    display: flex; align-items: center; justify-content: center; gap: 7px;
    height: 34px; border-radius: 7px; background: var(--accent); color: #1b0d08;
    font-size: 11px; font-weight: 600;
  }
  .export-gif:hover:not(:disabled) { background: var(--accent-hover); }
  .hint { font-size: 9px; line-height: 1.45; color: var(--text-4); }
  .hint.muted { color: var(--text-4); opacity: 0.8; }
</style>
