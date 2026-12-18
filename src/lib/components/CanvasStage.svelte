<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import {
    Crop, Film, FolderOpen, ImagePlus, Plus, RotateCw, Sparkles,
    Trash2,
  } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { ImageBank, renderToCanvas, type RenderInput } from '$lib/render/renderer.js';
  import { computeCellRects, hitTestCell, type CellRect } from '$lib/render/geometry.js';
  import {
    listenFileDrop, pickImageFiles, readPathAsFile, type PickedFile,
  } from '$lib/platform.js';
  import { loadGifDemo, loadPhotoDemo } from '$lib/demo.js';
  import { restoreAutosave } from '$lib/state/project.js';
  import ElementsLayer from './ElementsLayer.svelte';
  import { convertHeicIfNeeded } from '$lib/heic.js';

  const app = getAppState();
  const tr = $derived((key: string, params?: Record<string, string | number>) => t(app.locale, key, params));

  let canvasEl: HTMLCanvasElement | undefined = $state();
  let scrollEl: HTMLDivElement | undefined = $state();
  let bank = new ImageBank();

  let cellRects = $state<CellRect[]>([]);
  let pageW = $state(360);
  let pageH = $state(360);
  let renderW = $state(1024);
  let renderH = $state(1024);
  let isDraggingFiles = $state(false);
  let dragFrom = $state<number | null>(null);
  let dragTo = $state<number | null>(null);
  let dragMoved = false;
  let dragStart = { x: 0, y: 0 };
  let hoverIndex = $state<number | null>(null);
  let rotatingIndex = $state<number | null>(null);
  let rotatingAngle = $state(0);
  let rotationStartAngle = 0;
  let rotationStartPointer = 0;
  let cropDrag: null | {
    index: number;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    cell: CellRect;
  } = null;
  let emptyPointer: number | null = null;

  let renderToken = 0;
  let renderBusy = $state(false);
  let renderAgain = false;
  let renderFrameRequest = 0;
  let animationRaf = 0;
  let lastAnimationFrame = 0;
  let transformCommitTimer: ReturnType<typeof setTimeout> | null = null;

  function input(): RenderInput {
    return {
      collage: app.collage,
      images: [...app.collageImages],
      rotations: [...app.collageRotations],
      transforms: app.collageTransforms.map((transform) => ({ ...transform })),
      freeform: app.freeformItems.map((item) => ({ ...item })),
      texts: app.textItems.map((item) => ({ ...item })),
      stickers: app.stickerItems.map((item) => ({ ...item })),
    };
  }

  function updateFit() {
    if (!scrollEl) return;
    const availW = Math.max(180, scrollEl.clientWidth - 84);
    const availH = Math.max(180, scrollEl.clientHeight - 84);
    const aspect = app.currentAspect;
    const fitW = Math.max(160, Math.min(availW, availH * aspect));
    pageW = Math.round(fitW * app.viewZoom);
    pageH = Math.round(pageW / aspect);
  }

  async function renderNow() {
    if (!canvasEl) return;
    if (renderBusy) {
      renderAgain = true;
      return;
    }
    renderBusy = true;
    const token = ++renderToken;
    try {
      const images = app.collageImages;
      const background = app.collage.background.image;
      await bank.ensure(background ? [...images, background] : images);
      if (token !== renderToken) return;
      const previewWidth = Math.min(Math.max(640, app.collage.outputWidth), 1800);
      const previewHeight = Math.max(1, Math.round(previewWidth / app.currentAspect));
      const rects = await renderToCanvas(canvasEl, input(), bank, {
        width: previewWidth,
        height: previewHeight,
        timeMs: performance.now(),
        animateGif: true,
        gifSources: app.gifSources,
      });
      if (token !== renderToken) return;
      cellRects = rects;
      renderW = previewWidth;
      renderH = previewHeight;
    } catch (error) {
      app.toast(String(error), 'error');
    } finally {
      renderBusy = false;
      if (renderAgain) {
        renderAgain = false;
        scheduleRender();
      }
    }
  }

  function scheduleRender() {
    if (renderFrameRequest) return;
    renderFrameRequest = requestAnimationFrame(() => {
      renderFrameRequest = 0;
      renderNow();
    });
  }

  $effect(() => {
    // Read every visual input so Svelte knows when to re-render.
    app.collage.columns;
    app.collage.rows;
    app.collage.gap;
    app.collage.padding;
    app.collage.aspectRatio;
    app.collage.background;
    app.collage.outputWidth;
    app.collage.layout;
    app.collage.activeFigure;
    app.collage.borderWidth;
    app.collage.borderColor;
    app.collage.borderRadius;
    app.collage.shadowIntensity;
    app.collage.layoutMode;
    app.freeformItems.map((item) => `${item.x}:${item.y}:${item.w}:${item.h}:${item.z}`).join('|');
    app.textItems.map((item) => `${item.id}:${item.text}:${item.x}:${item.y}:${item.size}:${item.font}:${item.color}:${item.strokeColor}:${item.strokeWidth}:${item.background}:${item.padding}:${item.rotation}:${item.opacity}:${item.align}:${item.bold}:${item.italic}:${item.shadow}`).join('|');
    app.stickerItems.map((item) => `${item.id}:${item.sticker}:${item.x}:${item.y}:${item.size}:${item.rotation}:${item.opacity}`).join('|');
    app.collageRotations.join('|');
    app.collageTransforms.map((item) => `${item.zoom}:${item.offsetX}:${item.offsetY}`).join('|');
    app.collageImages.map((image) => image.id).join('|');
    app.collage.background.image?.id;
    app.gifVersion;
    app.viewZoom;
    app.currentAspect;
    untrack(() => {
      updateFit();
      scheduleRender();
    });
  });

  $effect(() => {
    // Recycle decoded bitmaps when photos are removed.
    const ids = new Set(app.collageImages.map((image) => image.id));
    if (app.collage.background.image) ids.add(app.collage.background.image.id);
    app.collageImages.length;
    app.collage.background.image?.id;
    untrack(() => bank.prune(ids));
  });

  $effect(() => {
    // Animated GIF preview ticker.
    app.gifVersion;
    app.gifPlayback;
    const animated = app.animatedGifCount > 0;
    if (!animated || !app.gifPlayback) {
      if (animationRaf) cancelAnimationFrame(animationRaf);
      animationRaf = 0;
      return;
    }
    if (animationRaf) return;
    lastAnimationFrame = 0;
    const tick = (now: number) => {
      animationRaf = requestAnimationFrame(tick);
      if (!app.gifPlayback) return;
      if (now - lastAnimationFrame < 1000 / 12) return;
      lastAnimationFrame = now;
      scheduleRender();
    };
    animationRaf = requestAnimationFrame(tick);
    return () => {
      if (animationRaf) cancelAnimationFrame(animationRaf);
      animationRaf = 0;
    };
  });

  function canvasPoint(event: PointerEvent | WheelEvent) {
    if (!canvasEl) return null;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvasEl.width,
      y: ((event.clientY - rect.top) / rect.height) * canvasEl.height,
    };
  }

  function cellAt(event: PointerEvent | WheelEvent): number | null {
    const point = canvasPoint(event);
    if (!point) return null;
    return hitTestCell(cellRects, point.x, point.y);
  }

  function cellStyle(cell: CellRect): string {
    const w = canvasEl?.width || 1;
    const h = canvasEl?.height || 1;
    return `left:${(cell.x / w) * 100}%;top:${(cell.y / h) * 100}%;width:${(cell.w / w) * 100}%;height:${(cell.h / h) * 100}%;`;
  }

  function shapeClass(cell: CellRect): string {
    return cell.shape === 'rect' ? '' : `shape-${cell.shape}`;
  }

  async function addPicked(picked: PickedFile[]) {
    if (picked.length === 0) return;
    const allowed = picked.filter((item) => item.file.type.startsWith('image/')
      || /\.(png|jpe?g|webp|gif|avif|bmp|heic|heif)$/i.test(item.file.name));
    if (allowed.length === 0) {
      app.toast(tr('errors.unsupportedFormat', { name: picked[0].file.name }), 'error');
      return;
    }
    const converted: { file: File; path: string; name: string }[] = [];
    let failed = 0;
    for (const item of allowed) {
      try {
        const file = await convertHeicIfNeeded(item.file);
        converted.push({ file, path: item.path, name: item.file.name });
      } catch {
        failed++;
      }
    }
    if (failed > 0) app.toast(tr('errors.heicFailed'), 'error');
    if (converted.length === 0) return;
    app.addImages(converted.map((item) => app.makeImage(item.file, item.path, item.name)));
    await app.syncGifs();
    scheduleRender();
  }

  async function chooseImages() {
    try {
      const picked = await pickImageFiles('image');
      await addPicked(picked);
    } catch (error) {
      app.toast(String(error), 'error');
    }
  }

  async function chooseGifs() {
    try {
      const picked = await pickImageFiles('gif');
      await addPicked(picked);
      if (picked.length) app.activeSection = 'gif';
    } catch (error) {
      app.toast(String(error), 'error');
    }
  }

  async function replaceImage(index: number) {
    try {
      const picked = await pickImageFiles('image', false);
      if (picked[0]) {
        const file = await convertHeicIfNeeded(picked[0].file);
        app.replaceImage(index, app.makeImage(file, picked[0].path, picked[0].file.name));
        await app.syncGifs();
        scheduleRender();
      }
    } catch (error) {
      app.toast(String(error), 'error');
    }
  }

  async function demo(mode: 'photo' | 'gif' = 'photo') {
    try {
      const picked = mode === 'gif' ? await loadGifDemo() : await loadPhotoDemo();
      await addPicked(picked);
      app.applyGridPreset(mode === 'gif' ? 2 : 3, 2);
      app.activeSection = mode === 'gif' ? 'gif' : 'layout';
      if (mode === 'gif') app.toast(tr('gif.subtitle'), 'info');
    } catch (error) {
      app.toast(String(error), 'error');
    }
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return;
    if (app.collage.layoutMode === 'freeform') {
      app.select(null);
      app.clearObjectSelection();
      return;
    }
    const index = cellAt(event);
    emptyPointer = null;
    if (index === null) {
      app.select(null);
      app.clearObjectSelection();
      return;
    }
    app.select(index);
    if (index >= app.collageImages.length) {
      emptyPointer = index;
      return;
    }
    if (app.cropIndex === index && cellRects[index]) {
      const transform = app.collageTransforms[index] ?? { zoom: 1, offsetX: 0, offsetY: 0 };
      cropDrag = {
        index,
        startX: event.clientX,
        startY: event.clientY,
        offsetX: transform.offsetX,
        offsetY: transform.offsetY,
        cell: cellRects[index],
      };
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      return;
    }
    dragFrom = index;
    dragTo = index;
    dragMoved = false;
    dragStart = { x: event.clientX, y: event.clientY };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent) {
    if (cropDrag) {
      const rect = canvasEl!.getBoundingClientRect();
      const dx = ((event.clientX - cropDrag.startX) / rect.width) * canvasEl!.width;
      const dy = ((event.clientY - cropDrag.startY) / rect.height) * canvasEl!.height;
      const offsetX = Math.max(-1, Math.min(1, cropDrag.offsetX + dx / Math.max(1, cropDrag.cell.w / 2)));
      const offsetY = Math.max(-1, Math.min(1, cropDrag.offsetY + dy / Math.max(1, cropDrag.cell.h / 2)));
      app.setTransform(cropDrag.index, { offsetX, offsetY });
      scheduleRender();
      return;
    }
    if (dragFrom !== null) {
      if (!dragMoved && Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > 4) {
        dragMoved = true;
      }
      const index = cellAt(event);
      dragTo = index !== null && index < app.collageImages.length ? index : null;
      return;
    }
    const index = cellAt(event);
    hoverIndex = index !== null && index < app.collageImages.length ? index : null;
  }

  function onPointerUp(event: PointerEvent) {
    if (cropDrag) {
      cropDrag = null;
      if (transformCommitTimer) clearTimeout(transformCommitTimer);
      app.pushHistory(true);
      if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) {
        (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
      }
      return;
    }
    if (dragFrom !== null && dragMoved && dragTo !== null && dragTo !== dragFrom) {
      app.swapImages(dragFrom, dragTo);
    } else if (emptyPointer !== null && dragFrom === null) {
      chooseImages();
    }
    dragFrom = null;
    dragTo = null;
    dragMoved = false;
    emptyPointer = null;
    if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    }
  }

  function onPointerCancel(event: PointerEvent) {
    cropDrag = null;
    dragFrom = null;
    dragTo = null;
    dragMoved = false;
    if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    }
  }

  function onPointerLeave() {
    if (!dragFrom && !cropDrag) hoverIndex = null;
  }

  function onWheel(event: WheelEvent) {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      app.zoomBy(event.deltaY > 0 ? -0.08 : 0.08);
      return;
    }
    if (app.cropIndex !== null && app.cropIndex === app.selectedIndex) {
      event.preventDefault();
      const index = app.cropIndex;
      const transform = app.collageTransforms[index] ?? { zoom: 1, offsetX: 0, offsetY: 0 };
      const next = Math.max(1, Math.min(4, transform.zoom + (event.deltaY > 0 ? -0.08 : 0.08)));
      app.setTransform(index, { zoom: next });
      scheduleRender();
      if (transformCommitTimer) clearTimeout(transformCommitTimer);
      transformCommitTimer = setTimeout(() => app.pushHistory(true), 280);
    }
  }

  function angleFromCenter(event: PointerEvent, cell: CellRect): number {
    const point = canvasPoint(event);
    if (!point) return 0;
    const cx = cell.x + cell.w / 2;
    const cy = cell.y + cell.h / 2;
    const deg = (Math.atan2(point.y - cy, point.x - cx) * 180) / Math.PI + 90;
    return ((deg % 360) + 360) % 360;
  }

  function startRotation(event: PointerEvent, index: number) {
    event.stopPropagation();
    event.preventDefault();
    const cell = cellRects[index];
    if (!cell) return;
    rotatingIndex = index;
    rotatingAngle = app.collageRotations[index] ?? 0;
    rotationStartAngle = rotatingAngle;
    rotationStartPointer = angleFromCenter(event, cell);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  function moveRotation(event: PointerEvent) {
    if (rotatingIndex === null) return;
    const cell = cellRects[rotatingIndex];
    if (!cell) return;
    let delta = angleFromCenter(event, cell) - rotationStartPointer;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const angle = ((rotationStartAngle + delta) % 360 + 360) % 360;
    rotatingAngle = angle;
    app.setRotation(rotatingIndex, angle);
    scheduleRender();
  }

  function endRotation(event: PointerEvent) {
    if (rotatingIndex === null) return;
    rotatingIndex = null;
    app.pushHistory(true);
    if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    }
  }

  function resetRotation(event: MouseEvent, index: number) {
    event.stopPropagation();
    event.preventDefault();
    app.setRotation(index, 0);
    app.pushHistory(true);
    scheduleRender();
  }

  function onEmptyKey(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
    if (app.selectedObject && (event.key === 'Delete' || event.key === 'Backspace')) {
      if (app.selectedObject.kind === 'text') app.removeText(app.selectedObject.id);
      else app.removeSticker(app.selectedObject.id);
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && app.selectedIndex !== null) {
      app.removeImage(app.selectedIndex);
      scheduleRender();
    }
    if (event.key === 'Escape' && app.cropIndex !== null) {
      app.cropIndex = null;
    }
  }

  async function onPaste(event: ClipboardEvent) {
    const items = Array.from(event.clipboardData?.items ?? []);
    const fileItem = items.find((item) => item.kind === 'file' && item.type.startsWith('image/'));
    const file = fileItem?.getAsFile();
    if (file) await addPicked([{ file, path: '' }]);
  }

  function onDragOver(event: DragEvent) {
    event.preventDefault();
    isDraggingFiles = true;
  }

  function onDragLeave(event: DragEvent) {
    if (event.currentTarget === event.target) isDraggingFiles = false;
  }

  async function onDrop(event: DragEvent) {
    event.preventDefault();
    isDraggingFiles = false;
    const files = Array.from(event.dataTransfer?.files ?? []);
    await addPicked(files.map((file) => ({ file, path: '' })));
  }

  onMount(() => {
    let unlistenDrop: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    (async () => {
      unlistenDrop = await listenFileDrop(
        async (paths) => {
          const picked: PickedFile[] = [];
          for (const path of paths) {
            const file = await readPathAsFile(path);
            if (file) picked.push({ file, path });
          }
          await addPicked(picked);
        },
        (over) => (isDraggingFiles = over),
      );
    })();
    if (scrollEl) {
      resizeObserver = new ResizeObserver(() => updateFit());
      resizeObserver.observe(scrollEl);
    }
    window.addEventListener('resize', updateFit);
    window.addEventListener('keydown', onEmptyKey);
    window.addEventListener('paste', onPaste);
    updateFit();
    scheduleRender();
    return () => {
      unlistenDrop?.();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateFit);
      window.removeEventListener('keydown', onEmptyKey);
      window.removeEventListener('paste', onPaste);
      if (animationRaf) cancelAnimationFrame(animationRaf);
      if (renderFrameRequest) cancelAnimationFrame(renderFrameRequest);
      if (transformCommitTimer) clearTimeout(transformCommitTimer);
      bank.clear();
    };
  });

  const selectedCell = $derived(app.selectedIndex !== null ? cellRects[app.selectedIndex] ?? null : null);
  const showCells = $derived(app.collage.layoutMode !== 'freeform');
  const selectedImage = $derived(app.selectedIndex !== null ? app.collageImages[app.selectedIndex] ?? null : null);
  const transparent = $derived(app.collage.background.type === 'transparent');
</script>

<div
  class="canvas-stage"
  role="region"
  aria-label={tr('app.name')}
  ondragover={onDragOver}
  ondragleave={onDragLeave}
  ondrop={onDrop}
>
  <div class="canvas-scroll" bind:this={scrollEl}>
    <div class="stage-inner">
      {#if app.collageImages.length === 0}
        <div class="empty-stage">
          <div class="empty-glow"></div>
          <div class="empty-icon"><ImagePlus size={26} /></div>
          <h1>{tr('empty.title')}</h1>
          <p>{tr('empty.subtitle')}</p>
          <div class="empty-actions">
            <button class="primary-action" onclick={chooseImages}><Plus size={16} />{tr('empty.add')}</button>
            <button class="secondary-action" onclick={() => demo('photo')}><Sparkles size={15} />{tr('empty.demo')}</button>
            <button class="demo-link" onclick={() => demo('gif')}><Film size={13} />{tr('empty.demoGif')}</button>
          </div>
          {#if app.hasAutosave}
            <button class="restore-link" onclick={() => restoreAutosave(app)}><FolderOpen size={14} />{tr('empty.restore')}</button>
          {/if}
          <span class="formats">{tr('empty.formats')}</span>
          <span class="local-line">{tr('empty.local')}</span>
        </div>
      {:else}
        <div
          class="page"
          class:checker={transparent}
          style="width:{pageW}px;height:{pageH}px"
          onpointerdown={onPointerDown}
          onpointermove={onPointerMove}
          onpointerup={onPointerUp}
          onpointercancel={onPointerCancel}
          onpointerleave={onPointerLeave}
          onwheel={onWheel}
          role="application"
          aria-label={tr('app.name')}
        >
          <canvas bind:this={canvasEl}></canvas>
          {#if showCells}
          <div class="overlay">
            {#each cellRects as cell, index}
              <div
                class="cell-box {shapeClass(cell)}"
                class:selected={app.selectedIndex === index}
                class:hovered={hoverIndex === index}
                class:dragging-from={dragFrom === index}
                class:dragging-to={dragTo === index && dragFrom !== index}
                style={cellStyle(cell)}
              ></div>
            {/each}
          </div>
          {/if}

          <ElementsLayer width={renderW} height={renderH} />

          {#if showCells && selectedCell && selectedImage}
            <div class="cell-controls" style={cellStyle(selectedCell)}>
              <div class="cell-tools">
                <button
                  class="cell-tool"
                  title={tr('layout.replace')}
                  onpointerdown={(event) => event.stopPropagation()}
                  onclick={() => replaceImage(app.selectedIndex!)}
                ><ImagePlus size={14} /></button>
                <button
                  class="cell-tool"
                  class:active={app.cropIndex === app.selectedIndex}
                  title={tr('layout.crop')}
                  onpointerdown={(event) => event.stopPropagation()}
                  onclick={() => app.toggleCrop(app.selectedIndex)}
                ><Crop size={14} /></button>
                <button
                  class="cell-tool"
                  title={tr('layout.resetCrop')}
                  onpointerdown={(event) => event.stopPropagation()}
                  onclick={() => app.resetTransform(app.selectedIndex!)}
                ><RotateCw size={14} /></button>
                <div class="tool-divider"></div>
                <button
                  class="cell-tool danger"
                  title={tr('layout.remove')}
                  onpointerdown={(event) => event.stopPropagation()}
                  onclick={() => app.removeImage(app.selectedIndex!)}
                ><Trash2 size={14} /></button>
              </div>
              <button
                class="rotate-handle"
                class:active={rotatingIndex === app.selectedIndex}
                title={tr('layout.rotate')}
                onpointerdown={(event) => startRotation(event, app.selectedIndex!)}
                onpointermove={moveRotation}
                onpointerup={endRotation}
                onpointercancel={endRotation}
                ondblclick={(event) => resetRotation(event, app.selectedIndex!)}
              ><RotateCw size={14} /></button>
              {#if rotatingIndex === app.selectedIndex}
                <span class="rotate-badge">{Math.round(rotatingAngle)}°</span>
              {/if}
              {#if app.cropIndex === app.selectedIndex}
                <span class="crop-hint">{tr('layout.figureHint')}</span>
              {/if}
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </div>

  {#if isDraggingFiles}
    <div class="drop-overlay">
      <div class="drop-card">
        <ImagePlus size={30} />
        <strong>{tr('empty.drop')}</strong>
        <span>{tr('empty.formats')}</span>
      </div>
    </div>
  {/if}

</div>

<style>
  .canvas-stage { flex: 1; min-width: 0; min-height: 0; position: relative; display: flex; flex-direction: column; background: var(--bg); }
  .canvas-scroll { flex: 1; min-height: 0; overflow: auto; background-image: radial-gradient(var(--border-soft) 1px, transparent 1px); background-size: 24px 24px; }
  .stage-inner {
    width: max-content;
    min-width: 100%;
    min-height: 100%;
    box-sizing: border-box;
    padding: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .page {
    position: relative;
    flex-shrink: 0;
    background: var(--surface);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.25), 0 24px 70px rgba(0, 0, 0, 0.45);
    overflow: hidden;
    touch-action: none;
    cursor: default;
  }
  .page.checker {
    background-color: #f4f4f4;
    background-image:
      linear-gradient(45deg, #d7d7d7 25%, transparent 25%),
      linear-gradient(-45deg, #d7d7d7 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #d7d7d7 75%),
      linear-gradient(-45deg, transparent 75%, #d7d7d7 75%);
    background-size: 18px 18px;
    background-position: 0 0, 0 9px, 9px -9px, -9px 0px;
  }
  canvas { width: 100%; height: 100%; display: block; transition: opacity 0.1s; }
  .overlay { position: absolute; inset: 0; pointer-events: none; }
  .cell-box {
    position: absolute;
    border: 2px solid transparent;
    box-sizing: border-box;
    transition: background 0.12s, border-color 0.12s, opacity 0.12s;
  }
  .cell-box.shape-circle, .cell-box.shape-ellipse { border-radius: 50%; }
  .cell-box.shape-hexagon { clip-path: polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%); }
  .cell-box.shape-diamond { clip-path: polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%); }
  .cell-box.shape-star { clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%); }
  .cell-box.hovered { border-color: rgba(255, 255, 255, 0.25); }
  .cell-box.selected { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent), 0 0 22px var(--accent-soft); z-index: 2; }
  .cell-box.dragging-from { background: var(--accent-soft); border-color: var(--accent); opacity: 0.6; }
  .cell-box.dragging-to { background: var(--accent-soft); border-color: var(--accent); box-shadow: inset 0 0 24px var(--accent-soft); }

  .cell-controls { position: absolute; z-index: 8; pointer-events: none; }
  .cell-tools {
    position: absolute; top: 8px; left: 50%; transform: translateX(-50%);
    display: flex; align-items: center; gap: 2px; padding: 3px;
    border-radius: 8px; background: rgba(15, 16, 20, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
    backdrop-filter: blur(8px);
    pointer-events: auto; max-width: calc(100% - 8px);
  }
  .cell-tool { width: 27px; height: 27px; border-radius: 5px; display: grid; place-items: center; color: #e8e9ec; }
  .cell-tool:hover { background: rgba(255, 255, 255, 0.12); }
  .cell-tool.active { background: var(--accent); color: #1a0d09; }
  .cell-tool.danger:hover { background: var(--red); color: #fff; }
  .tool-divider { width: 1px; height: 15px; background: rgba(255, 255, 255, 0.16); margin: 0 2px; }
  .rotate-handle {
    position: absolute; right: 8px; bottom: 8px; width: 29px; height: 29px; border-radius: 50%;
    background: rgba(15, 16, 20, 0.88); border: 1px solid rgba(255, 255, 255, 0.16);
    display: grid; place-items: center; color: #fff; cursor: grab;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35); pointer-events: auto;
  }
  .rotate-handle:hover, .rotate-handle.active { background: var(--accent); border-color: var(--accent); color: #1a0d09; }
  .rotate-badge {
    position: absolute; right: 44px; bottom: 14px; padding: 3px 7px;
    background: rgba(0, 0, 0, 0.82); color: #fff; border-radius: 4px;
    font-size: 10px; font-weight: 600; font-variant-numeric: tabular-nums; pointer-events: none;
  }
  .crop-hint {
    position: absolute; left: 50%; bottom: 8px; transform: translateX(-50%);
    padding: 4px 8px; border-radius: 5px; background: rgba(15, 16, 20, 0.84);
    color: #d8d9dd; font-size: 9.5px; white-space: nowrap; pointer-events: none;
    max-width: 90%; overflow: hidden; text-overflow: ellipsis;
  }

  .empty-stage {
    position: relative;
    width: min(560px, 80vw);
    padding: 38px 32px 26px;
    border: 1px dashed var(--border-strong);
    border-radius: 14px;
    background: color-mix(in srgb, var(--panel) 72%, transparent);
    display: flex; flex-direction: column; align-items: center; text-align: center;
    z-index: 1;
  }
  .empty-glow {
    position: absolute; width: 260px; height: 160px; top: -40px;
    background: radial-gradient(closest-side, var(--accent-soft), transparent);
    filter: blur(10px); pointer-events: none;
  }
  .empty-icon {
    width: 52px; height: 52px; border-radius: 14px;
    display: grid; place-items: center;
    background: var(--surface); border: 1px solid var(--border);
    color: var(--accent); margin-bottom: 14px;
  }
  h1 { font-size: 20px; font-weight: 600; letter-spacing: -0.35px; margin-bottom: 7px; }
  .empty-stage p { font-size: 12px; line-height: 1.5; color: var(--text-3); max-width: 390px; }
  .empty-actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin: 20px 0 12px; }
  .primary-action, .secondary-action {
    display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 16px;
    border-radius: 8px; font-size: 12px; font-weight: 600;
  }
  .primary-action { background: var(--accent); color: #1b0d08; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18); }
  .primary-action:hover { background: var(--accent-hover); }
  .secondary-action { background: var(--surface); color: var(--text-2); border: 1px solid var(--border); }
  .secondary-action:hover { border-color: var(--accent-line); color: var(--accent); }
  .demo-link { display: flex; align-items: center; gap: 5px; height: 36px; padding: 0 10px; color: var(--text-3); font-size: 10px; font-weight: 500; }
  .demo-link:hover { color: var(--accent); }
  .restore-link { display: flex; align-items: center; gap: 6px; font-size: 10.5px; color: var(--text-3); }
  .restore-link:hover { color: var(--accent); }
  .formats { margin-top: 18px; font-size: 9.5px; color: var(--text-4); letter-spacing: 0.3px; }
  .local-line { margin-top: 6px; font-size: 9.5px; color: var(--text-3); }

  .drop-overlay {
    position: absolute; inset: 0; z-index: 50;
    display: flex; align-items: center; justify-content: center;
    background: rgba(12, 13, 16, 0.82); backdrop-filter: blur(5px);
    pointer-events: none;
  }
  .drop-card {
    display: flex; flex-direction: column; align-items: center; gap: 8px;
    padding: 28px 38px; border: 1px dashed var(--accent); border-radius: 14px;
    background: var(--accent-soft); color: var(--accent);
  }
  .drop-card strong { font-size: 15px; font-weight: 600; }
  .drop-card span { font-size: 10px; color: var(--text-2); }


  @media (max-width: 900px) {
    .stage-inner { padding: 24px; }
    .empty-stage { width: min(420px, 88vw); padding: 28px 20px 20px; }
    h1 { font-size: 18px; }
    .cell-tools { top: 4px; }
  }
  @media (max-width: 640px), (pointer: coarse) {
    .stage-inner { padding: 12px; }
    .cell-tool { width: 34px; height: 34px; }
    .rotate-handle { width: 36px; height: 36px; right: 5px; bottom: 5px; }
    .cell-tools { padding: 2px; gap: 1px; }
    .cell-tool :global(svg) { width: 16px; height: 16px; }
    .empty-stage { padding: 24px 16px 18px; }
    .primary-action, .secondary-action, .demo-link { height: 42px; font-size: 13px; }
  }
</style>
