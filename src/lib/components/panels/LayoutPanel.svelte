<script lang="ts">
  import { Shuffle } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { GRID_PRESETS, LAYOUT_PRESETS, buildGridCells, defaultFigureCount, figureCells } from '$lib/render/layouts.js';
  import type { Cell, FigureKind } from '$lib/render/types.js';
  import Segmented from '../ui/Segmented.svelte';
  import Slider from '../ui/Slider.svelte';
  import MiniCollage from '../ui/MiniCollage.svelte';

  const app = getAppState();
  const tr = $derived((key: string, params?: Record<string, string | number>) => t(app.locale, key, params));

  type Library = 'grids' | 'layouts' | 'figures';
  let library = $state<Library>('grids');
  let countFilter = $state<'all' | '3' | '4' | '5' | '6'>('all');

  const figures: { kind: FigureKind; labelKey: string }[] = [
    { kind: 'circle', labelKey: 'figures.circle' },
    { kind: 'ellipse', labelKey: 'figures.ellipse' },
    { kind: 'pyramid', labelKey: 'figures.pyramid' },
    { kind: 'hexagon', labelKey: 'figures.hexagon' },
    { kind: 'honeycomb', labelKey: 'figures.honeycomb' },
    { kind: 'diamonds', labelKey: 'figures.diamonds' },
    { kind: 'stars', labelKey: 'figures.stars' },
  ];

  function passes(count: number): boolean {
    if (countFilter === 'all') return true;
    if (countFilter === '6') return count >= 6;
    return count === Number(countFilter);
  }

  const grids = $derived(GRID_PRESETS
    .map((preset) => ({ ...preset, cells: buildGridCells(preset.cols, preset.rows) }))
    .filter((preset) => passes(preset.cells.length)));

  const layouts = $derived(LAYOUT_PRESETS.filter((preset) => passes(preset.cells.length)));

  const figurePreviews = $derived(figures.map((figure) => ({
    ...figure,
    cells: figureCells(
      figure.kind,
      app.collage.activeFigure === figure.kind ? app.collage.figurePhotoCount : defaultFigureCount(figure.kind),
      app.collage.activeFigure === figure.kind ? app.collage.figureScale : 0.9,
    ),
  })));

  function sameCells(a: Cell[] | null, b: Cell[]): boolean {
    if (!a || a.length !== b.length) return false;
    return a.every((cell, index) => (
      Math.abs(cell.x - b[index].x) < 1e-6
      && Math.abs(cell.y - b[index].y) < 1e-6
      && Math.abs(cell.w - b[index].w) < 1e-6
      && Math.abs(cell.h - b[index].h) < 1e-6
      && (cell.shape ?? 'rect') === (b[index].shape ?? 'rect')
    ));
  }

  function isGridActive(cols: number, rows: number): boolean {
    return !app.collage.layout && !app.collage.activeFigure
      && app.collage.columns === cols && app.collage.rows === rows;
  }

  function isLayoutActive(cells: Cell[]): boolean {
    return !app.collage.activeFigure && sameCells(app.collage.layout, cells);
  }

  function isFigureActive(kind: FigureKind): boolean {
    return app.collage.activeFigure === kind;
  }

  const selectedTransform = $derived(
    app.selectedIndex !== null ? app.collageTransforms[app.selectedIndex] ?? { zoom: 1, offsetX: 0, offsetY: 0 } : null,
  );

  function setGap(value: number) {
    app.updateCollage('gap', value, false);
  }
  function commitGap() { app.commitHistory(); }
  function setPadding(value: number) {
    app.updateCollage('padding', value, false);
  }
  function commitPadding() { app.commitHistory(); }

  function setFigureCount(value: number) {
    app.updateFigureCount(value, false);
  }
  function setFigureScale(value: number) {
    app.updateFigureScale(value / 100, false);
  }
  function commitFigure() { app.commitHistory(); }

  function setSelectedZoom(value: number) {
    if (app.selectedIndex === null) return;
    app.setTransform(app.selectedIndex, { zoom: value });
  }
</script>

<div class="panel">
  {#if app.extraImageCount > 0}
    <div class="notice">{tr('layout.extraHint')}</div>
  {/if}

  <section>
    <div class="section-label">{tr('layout.format')}</div>
    <Segmented
      value={app.collage.aspectRatio}
      options={[
        { value: '1:1', label: '1:1' },
        { value: '4:5', label: '4:5' },
        { value: '16:9', label: '16:9' },
        { value: '9:16', label: '9:16' },
      ]}
      accent
      onselect={(value) => app.updateCollage('aspectRatio', value as typeof app.collage.aspectRatio)}
    />
  </section>

  <section class="mode-section">
    <div class="section-label"><span>{tr('layout.mode')}</span></div>
    <Segmented
      value={app.collage.layoutMode}
      options={[
        { value: 'structured', label: tr('layout.modeStructured') },
        { value: 'freeform', label: tr('layout.modeFreeform') },
      ]}
      accent
      onselect={(value) => app.setLayoutMode(value as 'structured' | 'freeform')}
    />
    {#if app.collage.layoutMode === 'freeform'}
      <p class="hint freeform-hint">{tr('layout.freeformHint')}</p>
      <div class="freeform-actions">
        {#if app.selectedIndex !== null}
          <button class="mini-btn" onclick={() => app.bringFreeformForward(app.selectedIndex!)}>{tr('elements.bringForward')}</button>
          <button class="mini-btn" onclick={() => app.sendFreeformBackward(app.selectedIndex!)}>{tr('elements.sendBackward')}</button>
        {/if}
        <button class="mini-btn reset" onclick={() => app.resetFreeform()}>{tr('layout.resetFreeform')}</button>
      </div>
    {/if}
  </section>

  {#if app.collage.layoutMode === 'structured'}
  <section>
    <div class="section-label">
      <span>{tr('layout.library')}</span>
      <span class="section-count">{library === 'grids' ? GRID_PRESETS.length : library === 'layouts' ? LAYOUT_PRESETS.length : figures.length}</span>
    </div>
    <Segmented
      value={library}
      options={[
        { value: 'grids', label: tr('layout.grids') },
        { value: 'layouts', label: tr('layout.layouts') },
        { value: 'figures', label: tr('layout.figures') },
      ]}
      onselect={(value) => (library = value as Library)}
    />

    {#if library !== 'figures'}
      <div class="filters">
        {#each ['all', '3', '4', '5', '6'] as filter}
          <button class="chip" class:active={countFilter === filter} onclick={() => (countFilter = filter as typeof countFilter)}>
            {filter === 'all' ? tr('layout.all') : filter === '6' ? '6+' : filter}
          </button>
        {/each}
      </div>
    {/if}

    {#if library === 'grids'}
      <div class="cards">
        {#each grids as preset}
          <button class="card" class:active={isGridActive(preset.cols, preset.rows)} onclick={() => app.applyGridPreset(preset.cols, preset.rows)}>
            <span class="preview"><MiniCollage cells={preset.cells} images={app.collageImages} /></span>
            <span class="card-label">{preset.label}</span>
            <span class="card-count">{preset.cells.length}</span>
          </button>
        {/each}
      </div>
    {:else if library === 'layouts'}
      <div class="cards">
        {#each layouts as preset}
          <button class="card" class:active={isLayoutActive(preset.cells)} onclick={() => app.applyLayoutPreset(preset)} title={`${tr(preset.nameKey)} · ${preset.cells.length}`}>
            <span class="preview"><MiniCollage cells={preset.cells} images={app.collageImages} /></span>
            <span class="card-label">{tr(preset.nameKey)}</span>
            <span class="card-count">{preset.cells.length}</span>
          </button>
        {/each}
      </div>
      {#if layouts.length === 0}
        <p class="empty-filter">{tr('layout.all')}: {countFilter}</p>
      {/if}
    {:else}
      <div class="cards figures">
        {#each figurePreviews as figure}
          <button class="card" class:active={isFigureActive(figure.kind)} onclick={() => app.applyFigure(figure.kind, defaultFigureCount(figure.kind), app.collage.figureScale)}>
            <span class="preview"><MiniCollage cells={figure.cells} images={app.collageImages} /></span>
            <span class="card-label">{tr(figure.labelKey)}</span>
          </button>
        {/each}
      </div>
    {/if}
  </section>

  {#if app.collage.activeFigure}
    <section>
      <div class="section-label">{tr('layout.figures')}</div>
      {#if app.collage.activeFigure === 'hexagon' || app.collage.activeFigure === 'honeycomb'}
        <p class="hint">{tr(app.collage.activeFigure === 'hexagon' ? 'layout.hexagonHint' : 'layout.honeycombHint')}</p>
      {:else}
        <Slider
          label={tr('layout.photoCount')}
          value={app.collage.figurePhotoCount}
          min={4}
          max={16}
          display={String(app.collage.figurePhotoCount)}
          oninput={setFigureCount}
          onchange={commitFigure}
        />
      {/if}
      <div class="spacer"></div>
      <Slider
        label={tr('layout.figureScale')}
        value={Math.round(app.collage.figureScale * 100)}
        min={50}
        max={150}
        step={5}
        display={`${Math.round(app.collage.figureScale * 100)}%`}
        oninput={setFigureScale}
        onchange={commitFigure}
      />
      <p class="hint">{tr('layout.figureHint')}</p>
    </section>
  {/if}
  {/if}

  {#if app.collage.layoutMode === 'structured'}
  <section>
    <div class="section-label">{tr('layout.spacing')}</div>
    <Slider label={tr('layout.gap')} value={app.collage.gap} min={0} max={48} display={`${app.collage.gap} px`} oninput={setGap} onchange={commitGap} />
    <Slider label={tr('layout.padding')} value={app.collage.padding} min={0} max={48} display={`${app.collage.padding} px`} oninput={setPadding} onchange={commitPadding} />
  </section>
  {/if}

  {#if app.selectedIndex !== null && selectedTransform}
    <section>
      <div class="section-label">
        <span>{tr('layout.selectedCell')}</span>
        <button class="text-btn" onclick={() => app.resetTransform(app.selectedIndex!)}>{tr('common.reset')}</button>
      </div>
      <Slider
        label={tr('layout.figureScale')}
        value={Math.round(selectedTransform.zoom * 100)}
        min={100}
        max={400}
        step={5}
        display={`${Math.round(selectedTransform.zoom * 100)}%`}
        oninput={(value) => { setSelectedZoom(value / 100); }}
        onchange={() => app.pushHistory(true)}
      />
      <p class="hint">{tr('layout.figureHint')}</p>
    </section>
  {/if}

  <button class="shuffle-btn" onclick={() => app.shuffleImages()} disabled={app.collageImages.length < 2}>
    <Shuffle size={14} />{tr('layout.shuffle')}
  </button>
</div>

<style>
  .panel { display: flex; flex-direction: column; gap: 18px; }
  .notice {
    padding: 8px 10px; border-radius: 6px;
    background: color-mix(in srgb, var(--amber) 10%, transparent);
    border: 1px solid color-mix(in srgb, var(--amber) 30%, transparent);
    color: var(--amber); font-size: 9.5px; line-height: 1.45;
  }
  section { display: flex; flex-direction: column; gap: 9px; }
  .section-label {
    display: flex; align-items: center; justify-content: space-between;
    font-size: 9px; font-weight: 600; letter-spacing: 1.15px; text-transform: uppercase;
    color: var(--text-4);
  }
  .section-count { font-size: 9px; letter-spacing: 0.2px; color: var(--text-4); text-transform: none; font-weight: 500; }
  .filters { display: flex; gap: 4px; margin-top: 2px; }
  .chip {
    height: 21px; padding: 0 8px; border-radius: 5px;
    border: 1px solid var(--border); color: var(--text-3);
    font-size: 9px; font-weight: 500;
  }
  .chip:hover { color: var(--text-2); border-color: var(--border-strong); }
  .chip.active { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent); }
  .cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px 6px; margin-top: 2px; }
  .card {
    position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px;
    min-width: 0; color: var(--text-3); font-size: 8.5px; font-weight: 500;
  }
  .preview {
    width: 100%; aspect-ratio: 1; border-radius: 5px; overflow: hidden;
    background: var(--surface-2); border: 1px solid var(--border);
    transition: border-color 0.12s, box-shadow 0.12s, transform 0.12s;
  }
  .card:hover .preview { border-color: var(--border-strong); transform: translateY(-1px); }
  .card.active .preview { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .card.active { color: var(--accent); }
  .card-label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .card-count {
    position: absolute; top: 3px; right: 3px; min-width: 13px; height: 13px; padding: 0 3px;
    display: grid; place-items: center; border-radius: 3px;
    background: rgba(0, 0, 0, 0.52); color: rgba(255, 255, 255, 0.8);
    font-size: 7.5px; font-variant-numeric: tabular-nums;
  }
  .card.active .card-count { background: var(--accent); color: #1a0d09; }
  .figures { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .spacer { height: 2px; }
  .hint { font-size: 9.5px; line-height: 1.45; color: var(--text-4); }
  .empty-filter { font-size: 10px; color: var(--text-4); }
  .text-btn { font-size: 9px; color: var(--text-3); text-transform: none; letter-spacing: 0; }
  .text-btn:hover { color: var(--accent); }
  .shuffle-btn {
    display: flex; align-items: center; justify-content: center; gap: 7px;
    height: 33px; border-radius: 7px; border: 1px solid var(--border);
    background: var(--surface); color: var(--text-2); font-size: 11px; font-weight: 500;
  }
  .shuffle-btn:hover:not(:disabled) { border-color: var(--accent-line); color: var(--accent); background: var(--accent-soft); }
  .freeform-hint { padding: 8px 9px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border-soft); }
  .freeform-actions { display: flex; flex-wrap: wrap; gap: 5px; }
  .mini-btn { flex: 1; min-width: 70px; height: 29px; padding: 0 7px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text-2); font-size: 9.5px; }
  .mini-btn:hover { border-color: var(--accent-line); color: var(--accent); }
  .mini-btn.reset { flex-basis: 100%; }
  @media (max-width: 900px) {
    .cards { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }
</style>
