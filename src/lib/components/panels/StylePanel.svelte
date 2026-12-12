<script lang="ts">
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { STYLE_PRESETS, type StylePreset } from '$lib/state/stylePresets.js';
  import Slider from '../ui/Slider.svelte';

  const app = getAppState();
  const tr = $derived((key: string) => t(app.locale, key));
  const colors = ['#ffffff', '#000000', '#1a1a1f', '#ff6b4a', '#4ecdc4', '#f5b942'];

  function isActive(preset: StylePreset): boolean {
    return app.collage.borderWidth === preset.borderWidth
      && app.collage.borderColor.toLowerCase() === preset.borderColor.toLowerCase()
      && app.collage.borderRadius === preset.borderRadius
      && app.collage.shadowIntensity === preset.shadowIntensity
      && app.collage.gap === preset.gap;
  }

  function apply(id: string) {
    app.applyStylePreset(id);
  }

  function setBorder(value: number) { app.updateCollage('borderWidth', value, false); }
  function setRadius(value: number) { app.updateCollage('borderRadius', value, false); }
  function setShadow(value: number) { app.updateCollage('shadowIntensity', value, false); }
  function commit() { app.commitHistory(); }

  function setColor(value: string) {
    app.updateCollage('borderColor', value, false);
  }
</script>

<div class="panel">
  <section>
    <div class="section-label"><span>{tr('style.presets')}</span><span class="section-count">{STYLE_PRESETS.length}</span></div>
    <div class="presets">
      {#each STYLE_PRESETS as preset}
        <button class="preset" class:active={isActive(preset)} onclick={() => apply(preset.id)} title={tr(preset.nameKey)}>
          <span
            class="preset-thumb"
            style="
              gap: {Math.max(1, Math.round(preset.gap / 5))}px;
              padding: {Math.max(1, Math.round(preset.gap / 5))}px;
              border-radius: {Math.min(6, Math.round(preset.borderRadius / 5))}px;
            "
          >
            {#each app.collageImages.slice(0, 4) as image}
              <img
                src={image.thumbUrl}
                alt=""
                style="
                  border: {Math.min(4, Math.round(preset.borderWidth / 4))}px solid {preset.borderColor};
                  border-radius: {Math.min(3, Math.round(preset.borderRadius / 6))}px;
                  box-shadow: 0 {Math.round(preset.shadowIntensity / 20)}px {Math.round(preset.shadowIntensity / 6)}px rgba(0,0,0,{preset.shadowIntensity / 180});
                "
              />
            {:else}
              {#each Array(4) as _}
                <span class="empty-tile"></span>
              {/each}
            {/each}
          </span>
          <span class="preset-label">{tr(preset.nameKey)}</span>
        </button>
      {/each}
    </div>
  </section>

  <section>
    <div class="section-label">{tr('style.advanced')}</div>
    <Slider label={tr('style.border')} value={app.collage.borderWidth} min={0} max={24} display={`${app.collage.borderWidth} px`} oninput={setBorder} onchange={commit} />
    {#if app.collage.borderWidth > 0}
      <div class="swatches">
        <span class="swatch-label">{tr('style.borderColor')}</span>
        <div class="swatch-row">
          {#each colors as color}
            <button
              class="swatch"
              class:active={app.collage.borderColor.toLowerCase() === color.toLowerCase()}
              style="background:{color}"
              title={color}
              onclick={() => { setColor(color); app.commitHistory(); }}
            ></button>
          {/each}
          <label class="custom-swatch" title={tr('style.customColor')}>
            <input
              type="color"
              value={app.collage.borderColor}
              oninput={(event) => setColor((event.currentTarget as HTMLInputElement).value)}
              onchange={commit}
            />
            <span style="background:{app.collage.borderColor}"></span>
          </label>
        </div>
      </div>
    {/if}
    <Slider label={tr('style.radius')} value={app.collage.borderRadius} min={0} max={48} display={`${app.collage.borderRadius} px`} oninput={setRadius} onchange={commit} />
    <Slider label={tr('style.shadow')} value={app.collage.shadowIntensity} min={0} max={100} display={`${app.collage.shadowIntensity}%`} oninput={setShadow} onchange={commit} />
  </section>
</div>

<style>
  .panel { display: flex; flex-direction: column; gap: 20px; }
  section { display: flex; flex-direction: column; gap: 9px; }
  .section-label {
    display: flex; align-items: center; justify-content: space-between;
    font-size: 9px; font-weight: 600; letter-spacing: 1.15px; text-transform: uppercase; color: var(--text-4);
  }
  .section-count { font-size: 9px; letter-spacing: 0; text-transform: none; font-weight: 500; }
  .presets { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .preset { display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 0; color: var(--text-3); font-size: 9px; }
  .preset-thumb {
    width: 100%; aspect-ratio: 1; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr;
    background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px;
    overflow: hidden; transition: border-color 0.12s, box-shadow 0.12s;
  }
  .preset:hover .preset-thumb { border-color: var(--border-strong); }
  .preset.active .preset-thumb { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .preset.active { color: var(--accent); }
  .preset-thumb img { width: 100%; height: 100%; object-fit: cover; min-width: 0; min-height: 0; }
  .empty-tile { background: var(--surface); }
  .preset-label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .swatches { display: flex; flex-direction: column; gap: 7px; margin: 1px 0 4px; }
  .swatch-label { font-size: 9.5px; color: var(--text-4); }
  .swatch-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .swatch {
    width: 24px; height: 24px; border-radius: 5px;
    border: 2px solid transparent; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.12);
  }
  .swatch:hover { transform: translateY(-1px); }
  .swatch.active { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .custom-swatch {
    position: relative; width: 24px; height: 24px; border-radius: 5px;
    border: 1px solid var(--border-strong); overflow: hidden; cursor: pointer;
    display: grid; place-items: center; background: var(--surface);
  }
  .custom-swatch input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .custom-swatch span { width: 12px; height: 12px; border-radius: 3px; box-shadow: 0 0 0 1px rgba(0,0,0,0.4); pointer-events: none; }
</style>
