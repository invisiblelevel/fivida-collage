<script lang="ts">
  import { Plus, X } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { pickImageFiles } from '$lib/platform.js';
  import { convertHeicIfNeeded } from '$lib/heic.js';

  const app = getAppState();
  const tr = $derived((key: string, params?: Record<string, string | number>) => t(app.locale, key, params));
  let dragIndex = $state<number | null>(null);
  let dragOver = $state<number | null>(null);

  async function add() {
    try {
      const picked = await pickImageFiles('image');
      if (!picked.length) return;
      const converted: { file: File; path: string; name: string }[] = [];
      for (const item of picked) {
        try {
          converted.push({ file: await convertHeicIfNeeded(item.file), path: item.path, name: item.file.name });
        } catch {
          app.toast(tr('errors.heicFailed'), 'error');
        }
      }
      if (!converted.length) return;
      app.addImages(converted.map((item) => app.makeImage(item.file, item.path, item.name)));
      await app.syncGifs();
    } catch (error) {
      app.toast(String(error), 'error');
    }
  }

  function onDragStart(event: DragEvent, index: number) {
    dragIndex = index;
    event.dataTransfer?.setData('text/fivida-image', String(index));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  function onDragOver(event: DragEvent, index: number) {
    event.preventDefault();
    dragOver = index;
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }

  function onDrop(event: DragEvent, index: number) {
    event.preventDefault();
    if (dragIndex !== null) app.moveImage(dragIndex, index);
    dragIndex = null;
    dragOver = null;
  }

  function onDragEnd() {
    dragIndex = null;
    dragOver = null;
  }
</script>

<footer class="filmstrip">
  <div class="meta">
    <div class="title-row">
      <span class="title">{tr('film.title')}</span>
      <span class="count">{tr('film.photos', { n: app.collageImages.length })}</span>
    </div>
    <div class="sub">
      <span>{tr('film.cells', { n: app.cellCount })}</span>
      {#if app.extraImageCount > 0}
        <span class="warning">{tr('film.extra', { n: app.extraImageCount })}</span>
      {/if}
    </div>
  </div>

  <div class="thumbs">
    {#each app.collageImages as image, index (image.id)}
      <div
        class="thumb"
        class:active={app.selectedIndex === index}
        class:dragging={dragIndex === index}
        class:drag-over={dragOver === index && dragIndex !== index}
        draggable="true"
        role="button"
        tabindex="0"
        title={image.name}
        onclick={() => app.select(index)}
        onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') app.select(index); }}
        ondragstart={(event) => onDragStart(event, index)}
        ondragover={(event) => onDragOver(event, index)}
        ondrop={(event) => onDrop(event, index)}
        ondragend={onDragEnd}
      >
        <img src={image.thumbUrl} alt={image.name} draggable="false" />
        {#if image.isGif}<span class="gif-badge">GIF</span>{/if}
        <button
          class="remove"
          title={tr('film.remove')}
          onclick={(event) => { event.stopPropagation(); app.removeImage(index); }}
        ><X size={11} /></button>
      </div>
    {/each}
    <button class="add-thumb" onclick={add} title={tr('film.add')}>
      <Plus size={18} />
    </button>
  </div>

  <div class="hint">
    <span>{tr('film.drag')}</span>
    <span class="paste">{tr('film.paste')}</span>
  </div>
</footer>

<style>
  .filmstrip {
    height: 96px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 0 18px;
    border-top: 1px solid var(--border);
    background: var(--panel);
    min-width: 0;
  }
  .meta { width: 130px; flex-shrink: 0; }
  .title-row { display: flex; align-items: baseline; gap: 7px; }
  .title { font-size: 10px; font-weight: 600; letter-spacing: 1.3px; text-transform: uppercase; color: var(--text-2); }
  .count { font-size: 9.5px; color: var(--text-4); font-variant-numeric: tabular-nums; }
  .sub { display: flex; align-items: center; gap: 6px; margin-top: 5px; font-size: 9.5px; color: var(--text-4); }
  .warning {
    display: inline-flex; align-items: center; padding: 2px 5px; border-radius: 4px;
    background: color-mix(in srgb, var(--amber) 13%, transparent);
    color: var(--amber); font-size: 9px; font-weight: 500; white-space: nowrap;
  }
  .thumbs { display: flex; align-items: center; gap: 8px; min-width: 0; overflow-x: auto; padding: 4px 0; }
  .thumb {
    position: relative; width: 58px; height: 58px; flex-shrink: 0;
    border-radius: 7px; overflow: hidden; border: 2px solid transparent;
    background: var(--surface); cursor: grab;
    transition: border-color 0.12s, opacity 0.12s, transform 0.12s;
  }
  .thumb img { width: 100%; height: 100%; object-fit: cover; opacity: 0.9; }
  .thumb:hover { border-color: var(--border-strong); }
  .thumb.active { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
  .thumb.active img { opacity: 1; }
  .thumb.dragging { opacity: 0.35; }
  .thumb.drag-over { border-color: var(--accent); transform: translateY(-2px); }
  .gif-badge {
    position: absolute; left: 3px; bottom: 3px; padding: 1px 4px; border-radius: 3px;
    background: rgba(0, 0, 0, 0.72); color: #fff; font-size: 7.5px; font-weight: 700; letter-spacing: 0.4px;
  }
  .remove {
    position: absolute; top: 3px; right: 3px; width: 16px; height: 16px;
    border-radius: 50%; background: rgba(0, 0, 0, 0.7); color: #fff;
    display: grid; place-items: center; opacity: 0; transition: opacity 0.12s;
  }
  .thumb:hover .remove, .thumb:focus-within .remove { opacity: 1; }
  .remove:hover { background: var(--red); }
  .add-thumb {
    width: 58px; height: 58px; flex-shrink: 0; border-radius: 7px;
    border: 1px dashed var(--border-strong); color: var(--text-3);
    display: grid; place-items: center;
  }
  .add-thumb:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
  .hint { margin-left: auto; display: flex; flex-direction: column; align-items: flex-end; gap: 3px; font-size: 9px; color: var(--text-4); white-space: nowrap; }
  .paste { color: var(--text-3); }
  @media (max-width: 1100px) { .hint { display: none; } }
  @media (max-width: 900px) {
    .filmstrip { height: 86px; padding: 0 12px; gap: 10px; }
    .meta { width: 96px; }
    .thumb, .add-thumb { width: 50px; height: 50px; }
  }
  @media (max-width: 640px) {
    .filmstrip { height: 78px; padding: 0 8px; gap: 6px; }
    .meta { display: none; }
    .thumbs { gap: 5px; padding: 4px 0; }
    .thumb, .add-thumb { width: 54px; height: 54px; }
    .remove { opacity: 1; width: 20px; height: 20px; top: 2px; right: 2px; background: rgba(0,0,0,0.78); }
    .add-thumb { border-radius: 8px; }
  }
</style>
