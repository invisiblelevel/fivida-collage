<script lang="ts">
  import { ImagePlus, Trash2 } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { getPatternSVG } from '$lib/patterns/patterns.js';
  import type { PatternKind } from '$lib/render/types.js';
  import { pickImageFiles } from '$lib/platform.js';
  import { convertHeicIfNeeded } from '$lib/heic.js';
  import Segmented from '../ui/Segmented.svelte';
  import Slider from '../ui/Slider.svelte';

  const app = getAppState();
  const tr = $derived((key: string) => t(app.locale, key));
  const colors = ['#ffffff', '#000000', '#1a1a1f', '#ff6b4a', '#4ecdc4', '#f5b942'];
  const patterns: PatternKind[] = [
    'dots', 'grid', 'grid-bold', 'diagonal', 'diagonal-cross', 'chevron',
    'waves', 'crosses', 'plus-grid', 'triangles', 'hexagons', 'circles',
    'dashes', 'confetti',
  ];

  function patternUrl(kind: PatternKind): string {
    const svg = getPatternSVG(kind, app.collage.background.patternColor);
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  function setType(value: string) {
    app.updateBackground('type', value as typeof app.collage.background.type);
  }

  function setPatternScale(value: number) {
    app.updateBackground('patternScale', value, false);
  }

  function commit() { app.commitHistory(); }

  async function upload() {
    try {
      const picked = await pickImageFiles('image', false);
      if (picked[0]) {
        const file = await convertHeicIfNeeded(picked[0].file);
        app.setBackgroundImage(app.makeImage(file, picked[0].path, picked[0].file.name));
      }
    } catch (error) {
      app.toast(String(error), 'error');
    }
  }
</script>

<div class="panel">
  <section>
    <div class="section-label">{tr('background.type')}</div>
    <Segmented
      value={app.collage.background.type}
      options={[
        { value: 'color', label: tr('background.color') },
        { value: 'pattern', label: tr('background.pattern') },
        { value: 'image', label: tr('background.image') },
        { value: 'transparent', label: tr('background.transparentShort') },
      ]}
      onselect={setType}
    />
  </section>

  {#if app.collage.background.type === 'color'}
    <section>
      <div class="section-label">{tr('background.color')}</div>
      <div class="swatches">
        {#each colors as color}
          <button
            class="swatch"
            class:active={app.collage.background.color.toLowerCase() === color.toLowerCase()}
            style="background:{color}"
            title={color}
            onclick={() => app.updateBackground('color', color)}
          ></button>
        {/each}
        <label class="custom-swatch" title={tr('background.customColor')}>
          <input
            type="color"
            value={app.collage.background.color}
            oninput={(event) => app.updateBackground('color', (event.currentTarget as HTMLInputElement).value, false)}
            onchange={commit}
          />
          <span style="background:{app.collage.background.color}"></span>
        </label>
      </div>
    </section>
  {/if}

  {#if app.collage.background.type === 'pattern'}
    <section>
      <div class="section-label"><span>{tr('background.pattern')}</span><span class="section-count">14</span></div>
      <div class="pattern-grid">
        {#each patterns as kind}
          <button
            class="pattern"
            class:active={app.collage.background.pattern === kind}
            title={kind}
            style="background-color:{app.collage.background.color};background-image:{patternUrl(kind)};background-size:34px 34px;"
            onclick={() => app.updateBackground('pattern', kind)}
          ></button>
        {/each}
      </div>
      <p class="hint">{tr('background.patternHint')}</p>
    </section>
    <section>
      <div class="section-label">{tr('background.patternColor')}</div>
      <div class="swatches">
        {#each colors as color}
          <button
            class="swatch"
            class:active={app.collage.background.patternColor.toLowerCase() === color.toLowerCase()}
            style="background:{color}"
            title={color}
            onclick={() => app.updateBackground('patternColor', color)}
          ></button>
        {/each}
        <label class="custom-swatch" title={tr('background.customColor')}>
          <input
            type="color"
            value={app.collage.background.patternColor}
            oninput={(event) => app.updateBackground('patternColor', (event.currentTarget as HTMLInputElement).value, false)}
            onchange={commit}
          />
          <span style="background:{app.collage.background.patternColor}"></span>
        </label>
      </div>
      <Slider
        label={tr('background.patternScale')}
        value={Math.round(app.collage.background.patternScale * 100)}
        min={50}
        max={300}
        step={10}
        display={`${Math.round(app.collage.background.patternScale * 100)}%`}
        oninput={(value) => setPatternScale(value / 100)}
        onchange={commit}
      />
    </section>
  {/if}

  {#if app.collage.background.type === 'image'}
    <section>
      {#if app.collage.background.image}
        <div class="bg-preview">
          <img src={app.collage.background.image.thumbUrl} alt="" />
          <div class="bg-actions">
            <button onclick={upload}><ImagePlus size={13} />{tr('background.replace')}</button>
            <button class="danger" onclick={() => app.clearBackgroundImage()}><Trash2 size={13} />{tr('background.remove')}</button>
          </div>
        </div>
        <Segmented
          value={app.collage.background.imageFit}
          options={[
            { value: 'cover', label: tr('background.cover') },
            { value: 'contain', label: tr('background.contain') },
            { value: 'stretch', label: tr('background.stretch') },
          ]}
          onselect={(value) => app.updateBackground('imageFit', value as typeof app.collage.background.imageFit)}
        />
        {#if app.collage.background.imageFit === 'contain'}
          <div class="swatches">
            <span class="swatch-label">{tr('background.backdrop')}</span>
            <div class="swatch-row">
              {#each colors as color}
                <button
                  class="swatch"
                  class:active={app.collage.background.imageBackdrop === color}
                  style="background:{color}"
                  title={color}
                  onclick={() => app.updateBackground('imageBackdrop', color)}
                ></button>
              {/each}
            </div>
          </div>
        {/if}
      {:else}
        <button class="upload" onclick={upload}><ImagePlus size={15} />{tr('background.upload')}</button>
      {/if}
    </section>
  {/if}

  {#if app.collage.background.type === 'transparent'}
    <p class="hint">{tr('background.transparentHint')}</p>
  {/if}
</div>

<style>
  .panel { display: flex; flex-direction: column; gap: 19px; }
  section { display: flex; flex-direction: column; gap: 9px; }
  .section-label {
    display: flex; align-items: center; justify-content: space-between;
    font-size: 9px; font-weight: 600; letter-spacing: 1.15px; text-transform: uppercase; color: var(--text-4);
  }
  .section-count { font-size: 9px; letter-spacing: 0; text-transform: none; font-weight: 500; }
  .hint { font-size: 9.5px; line-height: 1.45; color: var(--text-4); }
  .swatches { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .swatch {
    width: 26px; height: 26px; border-radius: 5px; border: 2px solid transparent;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,0.12);
  }
  .swatch:hover { transform: translateY(-1px); }
  .swatch.active { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .custom-swatch {
    position: relative; width: 26px; height: 26px; border-radius: 5px;
    border: 1px solid var(--border-strong); overflow: hidden; cursor: pointer;
    display: grid; place-items: center; background: var(--surface);
  }
  .custom-swatch input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .custom-swatch span { width: 13px; height: 13px; border-radius: 3px; box-shadow: 0 0 0 1px rgba(0,0,0,0.4); pointer-events: none; }
  .pattern-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
  .pattern {
    aspect-ratio: 1; border-radius: 5px; border: 2px solid transparent;
    background-repeat: repeat; background-position: center;
  }
  .pattern:hover { transform: scale(1.04); }
  .pattern.active { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .bg-preview { position: relative; border-radius: 7px; overflow: hidden; border: 1px solid var(--border); height: 112px; background: var(--surface); }
  .bg-preview img { width: 100%; height: 100%; object-fit: cover; }
  .bg-actions { position: absolute; inset: auto 6px 6px; display: flex; gap: 5px; justify-content: flex-end; }
  .bg-actions button {
    display: flex; align-items: center; gap: 4px; height: 24px; padding: 0 7px;
    border-radius: 4px; background: rgba(15,16,20,0.82); color: #fff; font-size: 9px;
  }
  .bg-actions button:hover { background: var(--accent); color: #1a0d09; }
  .bg-actions button.danger:hover { background: var(--red); color: #fff; }
  .upload {
    display: flex; align-items: center; justify-content: center; gap: 7px;
    height: 38px; border-radius: 7px; border: 1px dashed var(--border-strong);
    color: var(--text-2); font-size: 10.5px; background: var(--surface);
  }
  .upload:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
  .swatch-label { font-size: 9.5px; color: var(--text-4); }
  .swatch-row { display: flex; gap: 6px; flex-wrap: wrap; width: 100%; }
</style>
