<script lang="ts">
  import { onMount } from 'svelte';
  import { ArrowDown, ArrowUp, Copy, RotateCw, Trash2 } from '@lucide/svelte';
  import { getAppState } from '$lib/state/appState.svelte.js';
  import { t } from '$lib/i18n/index.js';
  import { ensureTextFonts, measureTextItem } from '$lib/render/text.js';
  import type { StickerItem, TextItem } from '$lib/render/types.js';

  let { width = 1024, height = 1024 }: { width?: number; height?: number } = $props();
  const app = getAppState();
  const tr = $derived((key: string) => t(app.locale, key));
  const aspect = $derived(height > 0 ? width / height : 1);

  let layerEl: HTMLDivElement | undefined = $state();
  let fontEpoch = $state(0);
  let loadedFontSignature = '';

  type Kind = 'text' | 'sticker' | 'photo';
  type Mode = 'move' | 'resize' | 'rotate' | 'pinch';
  interface Active {
    kind: Kind;
    id: string;
    index?: number;
    mode: Mode;
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
    baseW?: number;
    baseH?: number;
    baseSize?: number;
    baseRot: number;
    centerX: number;
    centerY: number;
    startDist: number;
    startAngle: number;
    moved: boolean;
    pointers: Map<number, { x: number; y: number }>;
    pinch?: {
      midX: number;
      midY: number;
      dist: number;
      angle: number;
      x: number;
      y: number;
      w?: number;
      h?: number;
      size?: number;
      rot: number;
    };
  }
  let active: Active | null = null;

  $effect(() => {
    const signature = app.textItems.map((item) => item.font).join(',');
    if (!signature || signature === loadedFontSignature) return;
    loadedFontSignature = signature;
    ensureTextFonts(app.textItems).then(() => { fontEpoch++; });
  });

  function boxStyleText(item: TextItem): string {
    fontEpoch;
    const bounds = measureTextItem(item);
    const w = bounds.width / 1024;
    const h = bounds.height / 1024;
    return `left:${(item.x - w / 2) * 100}%;top:${(item.y - h * aspect / 2) * 100}%;width:${w * 100}%;height:${h * aspect * 100}%;transform:rotate(${item.rotation}deg);`;
  }

  function boxStyleSticker(item: StickerItem): string {
    const s = item.size / 1024;
    return `left:${(item.x - s / 2) * 100}%;top:${(item.y - s * aspect / 2) * 100}%;width:${s * 100}%;height:${s * aspect * 100}%;transform:rotate(${item.rotation}deg);`;
  }

  function boxStylePhoto(index: number): string {
    const item = app.freeformItems[index];
    if (!item) return '';
    const rotation = app.collageRotations[index] ?? 0;
    return `left:${item.x * 100}%;top:${item.y * 100}%;width:${item.w * 100}%;height:${item.h * 100}%;transform:rotate(${rotation}deg);`;
  }

  function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(max, value));
  }

  function isSelected(kind: Kind, id: string, index?: number) {
    if (kind === 'photo') return app.selectedIndex === index;
    return app.selectedObject?.kind === kind && app.selectedObject.id === id;
  }

  function rect() {
    return layerEl?.getBoundingClientRect();
  }

  function itemAngle(cx: number, cy: number, px: number, py: number) {
    return (Math.atan2(py - cy, px - cx) * 180) / Math.PI;
  }

  function angleDelta(a: number, b: number) {
    let d = a - b;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  }

  function readBase(kind: Kind, id: string, index?: number) {
    if (kind === 'text') {
      const item = app.textItems.find((entry) => entry.id === id);
      return item ? { x: item.x, y: item.y, size: item.size, rot: item.rotation } : null;
    }
    if (kind === 'sticker') {
      const item = app.stickerItems.find((entry) => entry.id === id);
      return item ? { x: item.x, y: item.y, size: item.size, rot: item.rotation } : null;
    }
    const item = index !== undefined ? app.freeformItems[index] : undefined;
    return item ? { x: item.x, y: item.y, w: item.w, h: item.h, rot: app.collageRotations[index!] ?? 0 } : null;
  }

  function beginInteraction(event: PointerEvent, kind: Kind, id: string, index: number | undefined, mode: Mode) {
    event.stopPropagation();
    event.preventDefault();
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    if (kind === 'photo') app.select(index ?? null);
    else app.selectObject(kind, id);

    const lr = rect();
    if (!lr) return;
    const same = active && active.kind === kind && active.id === id;
    if (same && active && active.pointers.size < 2) {
      active.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (active.pointers.size === 2) {
        const [a, b] = Array.from(active.pointers.values());
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const angle = itemAngle(a.x, a.y, b.x, b.y);
        active.pinch = {
          midX, midY, dist, angle,
          x: active.baseX, y: active.baseY, w: active.baseW, h: active.baseH,
          size: active.baseSize, rot: active.baseRot,
        };
        active.mode = 'pinch';
      }
      (event.currentTarget as HTMLElement)?.setPointerCapture?.(event.pointerId);
      return;
    }

    const base = readBase(kind, id, index);
    if (!base) return;
    const cx = lr.left + (base.x + (base.w ?? 0) / 2) * lr.width;
    const cy = lr.top + (base.y + (base.h ?? 0) / 2) * lr.height;
    active = {
      kind, id, index, mode,
      startX: event.clientX,
      startY: event.clientY,
      baseX: base.x,
      baseY: base.y,
      baseW: base.w,
      baseH: base.h,
      baseSize: base.size,
      baseRot: base.rot,
      centerX: cx,
      centerY: cy,
      startDist: Math.max(1, Math.hypot(event.clientX - cx, event.clientY - cy)),
      startAngle: itemAngle(cx, cy, event.clientX, event.clientY),
      moved: false,
      pointers: new Map([[event.pointerId, { x: event.clientX, y: event.clientY }]]),
    };
    (event.currentTarget as HTMLElement)?.setPointerCapture?.(event.pointerId);
  }

  function updateLive(activeItem: Active, patch: { x?: number; y?: number; w?: number; h?: number; size?: number; rot?: number }) {
    if (activeItem.kind === 'text') {
      const update: Partial<TextItem> = {};
      if (patch.x !== undefined) update.x = patch.x;
      if (patch.y !== undefined) update.y = patch.y;
      if (patch.size !== undefined) update.size = patch.size;
      if (patch.rot !== undefined) update.rotation = patch.rot;
      app.updateText(activeItem.id, update, false);
    } else if (activeItem.kind === 'sticker') {
      const update: Partial<StickerItem> = {};
      if (patch.x !== undefined) update.x = patch.x;
      if (patch.y !== undefined) update.y = patch.y;
      if (patch.size !== undefined) update.size = patch.size;
      if (patch.rot !== undefined) update.rotation = patch.rot;
      app.updateSticker(activeItem.id, update, false);
    } else if (activeItem.index !== undefined) {
      const update: Record<string, number> = {};
      if (patch.x !== undefined) update.x = patch.x;
      if (patch.y !== undefined) update.y = patch.y;
      if (patch.w !== undefined) update.w = patch.w;
      if (patch.h !== undefined) update.h = patch.h;
      if (Object.keys(update).length) app.updateFreeformItem(activeItem.index, update, false);
      if (patch.rot !== undefined) app.setRotation(activeItem.index, patch.rot);
    }
  }

  function onPointerMove(event: PointerEvent) {
    if (!active || !active.pointers.has(event.pointerId)) return;
    active.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const lr = rect();
    if (!lr) return;
    if (active.mode === 'pinch' && active.pinch && active.pointers.size >= 2) {
      const [a, b] = Array.from(active.pointers.values());
      const dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      const angle = itemAngle(a.x, a.y, b.x, b.y);
      const scale = clamp(dist / active.pinch.dist, 0.2, 5);
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const dx = (midX - active.pinch.midX) / lr.width;
      const dy = (midY - active.pinch.midY) / lr.height;
      const patch: { x: number; y: number; rot: number; w?: number; h?: number; size?: number } = {
        x: active.pinch.x + dx,
        y: active.pinch.y + dy,
        rot: active.pinch.rot + angleDelta(angle, active.pinch.angle),
      };
      if (active.pinch.w !== undefined && active.pinch.h !== undefined) {
        patch.w = active.pinch.w * scale;
        patch.h = active.pinch.h * scale;
        patch.x = clamp(patch.x, 0, Math.max(0, 1 - patch.w));
        patch.y = clamp(patch.y, 0, Math.max(0, 1 - patch.h));
      } else if (active.pinch.size !== undefined) {
        patch.size = active.pinch.size * scale;
        patch.x = clamp(patch.x, 0, 1);
        patch.y = clamp(patch.y, 0, 1);
      }
      active.moved = true;
      updateLive(active, patch);
      return;
    }
    if (active.mode === 'move') {
      const dx = (event.clientX - active.startX) / lr.width;
      const dy = (event.clientY - active.startY) / lr.height;
      if (active.baseW !== undefined && active.baseH !== undefined) {
        updateLive(active, {
          x: clamp(active.baseX + dx, 0, Math.max(0, 1 - active.baseW)),
          y: clamp(active.baseY + dy, 0, Math.max(0, 1 - active.baseH)),
        });
      } else {
        updateLive(active, {
          x: clamp(active.baseX + dx, 0, 1),
          y: clamp(active.baseY + dy, 0, 1),
        });
      }
      if (Math.abs(dx) + Math.abs(dy) > 0.001) active.moved = true;
      return;
    }
    if (active.mode === 'rotate') {
      const angle = itemAngle(active.centerX, active.centerY, event.clientX, event.clientY);
      const rot = active.baseRot + angleDelta(angle, active.startAngle);
      active.moved = true;
      updateLive(active, { rot });
      return;
    }
    if (active.mode === 'resize') {
      const dist = Math.hypot(event.clientX - active.centerX, event.clientY - active.centerY);
      const scale = clamp(dist / active.startDist, 0.2, 5);
      active.moved = true;
      if (active.baseSize !== undefined) {
        updateLive(active, { size: clamp(active.baseSize * scale, 12, 420) });
      } else if (active.baseW !== undefined && active.baseH !== undefined) {
        const w = clamp(active.baseW * scale, 0.08, 1.5);
        const h = clamp(active.baseH * scale, 0.08, 1.5);
        const cx = active.baseX + active.baseW / 2;
        const cy = active.baseY + active.baseH / 2;
        updateLive(active, { w, h, x: clamp(cx - w / 2, -0.25, 1.25), y: clamp(cy - h / 2, -0.25, 1.25) });
      }
    }
  }

  function finishPointer(event: PointerEvent) {
    if (!active) return;
    if (!active.pointers.has(event.pointerId)) return;
    const wasMoved = active.moved;
    active.pointers.delete(event.pointerId);
    if (active.pointers.size > 0) return;
    active = null;
    if (wasMoved) app.pushHistory(true);
  }

  onMount(() => {
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishPointer);
    window.addEventListener('pointercancel', finishPointer);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishPointer);
      window.removeEventListener('pointercancel', finishPointer);
    };
  });

  function rotate90(event: MouseEvent, index: number) {
    event.stopPropagation();
    app.setRotation(index, ((app.collageRotations[index] ?? 0) + 90) % 360);
    app.pushHistory(true);
  }
</script>

<div class="elements-layer" bind:this={layerEl} style="touch-action:none">
  {#each app.stickerItems as item (item.id)}
    <div
      class="object-box sticker-box"
      class:selected={isSelected('sticker', item.id)}
      style={boxStyleSticker(item)}
      role="button"
      tabindex="0"
      aria-label={tr('elements.sticker')}
      onpointerdown={(event) => beginInteraction(event, 'sticker', item.id, undefined, 'move')}
    >
      {#if isSelected('sticker', item.id)}
        <div class="object-tools">
          <button class="obj-tool" title={tr('common.duplicate')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.duplicateSticker(item.id)}><Copy size={12} /></button>
          <button class="obj-tool" title={tr('elements.bringForward')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.bringElementForward('sticker', item.id)}><ArrowUp size={12} /></button>
          <button class="obj-tool" title={tr('elements.sendBackward')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.sendElementBackward('sticker', item.id)}><ArrowDown size={12} /></button>
          <button class="obj-tool danger" title={tr('common.remove')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.removeSticker(item.id)}><Trash2 size={12} /></button>
        </div>
        <button type="button" class="resize-handle" aria-label={tr('elements.resize')} onpointerdown={(event) => beginInteraction(event, 'sticker', item.id, undefined, 'resize')}></button>
        <button type="button" class="rotate-handle" aria-label={tr('elements.rotate')} onpointerdown={(event) => beginInteraction(event, 'sticker', item.id, undefined, 'rotate')}><RotateCw size={11} /></button>
      {/if}
    </div>
  {/each}

  {#each app.textItems as item (item.id)}
    <div
      class="object-box text-box"
      class:selected={isSelected('text', item.id)}
      style={boxStyleText(item)}
      role="button"
      tabindex="0"
      aria-label={tr('elements.text')}
      onpointerdown={(event) => beginInteraction(event, 'text', item.id, undefined, 'move')}
    >
      {#if isSelected('text', item.id)}
        <div class="object-tools">
          <button class="obj-tool" title={tr('common.duplicate')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.duplicateText(item.id)}><Copy size={12} /></button>
          <button class="obj-tool" title={tr('elements.bringForward')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.bringElementForward('text', item.id)}><ArrowUp size={12} /></button>
          <button class="obj-tool" title={tr('elements.sendBackward')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.sendElementBackward('text', item.id)}><ArrowDown size={12} /></button>
          <button class="obj-tool danger" title={tr('common.remove')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.removeText(item.id)}><Trash2 size={12} /></button>
        </div>
        <button type="button" class="resize-handle" aria-label={tr('elements.resize')} onpointerdown={(event) => beginInteraction(event, 'text', item.id, undefined, 'resize')}></button>
        <button type="button" class="rotate-handle" aria-label={tr('elements.rotate')} onpointerdown={(event) => beginInteraction(event, 'text', item.id, undefined, 'rotate')}><RotateCw size={11} /></button>
      {/if}
    </div>
  {/each}

  {#if app.collage.layoutMode === 'freeform'}
    {#each app.freeformItems as item, index (app.collageImages[index]?.id ?? index)}
      {#if app.collageImages[index]}
        <div
          class="object-box photo-box"
          class:selected={app.selectedIndex === index}
          style={boxStylePhoto(index)}
          role="button"
          tabindex="0"
          aria-label={tr('elements.photo')}
          onpointerdown={(event) => beginInteraction(event, 'photo', app.collageImages[index].id, index, 'move')}
        >
          {#if app.selectedIndex === index}
            <div class="object-tools">
              <button class="obj-tool" title={tr('elements.rotate90')} onpointerdown={(e) => e.stopPropagation()} onclick={(e) => rotate90(e, index)}><RotateCw size={12} /></button>
              <button class="obj-tool" title={tr('elements.bringForward')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.bringFreeformForward(index)}><ArrowUp size={12} /></button>
              <button class="obj-tool" title={tr('elements.sendBackward')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.sendFreeformBackward(index)}><ArrowDown size={12} /></button>
              <button class="obj-tool danger" title={tr('common.remove')} onpointerdown={(e) => e.stopPropagation()} onclick={() => app.removeImage(index)}><Trash2 size={12} /></button>
            </div>
            <button type="button" class="resize-handle" aria-label={tr('elements.resize')} onpointerdown={(event) => beginInteraction(event, 'photo', app.collageImages[index].id, index, 'resize')}></button>
            <button type="button" class="rotate-handle" aria-label={tr('elements.rotate')} onpointerdown={(event) => beginInteraction(event, 'photo', app.collageImages[index].id, index, 'rotate')}><RotateCw size={11} /></button>
          {/if}
        </div>
      {/if}
    {/each}
  {/if}
</div>

<style>
  .elements-layer { position: absolute; inset: 0; pointer-events: none; z-index: 6; }
  .object-box {
    position: absolute; box-sizing: border-box; pointer-events: auto; touch-action: none;
    border: 1.5px solid transparent; cursor: move; transform-origin: center;
    user-select: none; -webkit-user-select: none;
  }
  .object-box.selected { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent), 0 0 16px var(--accent-soft); }
  .sticker-box { border-radius: 4px; z-index: 2; }
  .text-box { border-radius: 3px; z-index: 2; }
  .photo-box { border-radius: 3px; z-index: 1; }
  .object-box.selected { z-index: 4; }
  .object-tools {
    position: absolute; top: 3px; right: 3px; display: flex; gap: 1px; padding: 2px;
    border-radius: 6px; background: rgba(15, 16, 20, 0.9); border: 1px solid rgba(255,255,255,0.14);
    box-shadow: 0 3px 10px rgba(0,0,0,0.35); pointer-events: auto; z-index: 2;
  }
  .obj-tool { width: 24px; height: 24px; display: grid; place-items: center; border-radius: 4px; color: #e8e9ec; }
  .obj-tool:hover { background: rgba(255,255,255,0.14); }
  .obj-tool.danger:hover { background: var(--red); color: white; }
  .resize-handle, .rotate-handle {
    position: absolute; display: grid; place-items: center; pointer-events: auto; touch-action: none;
    background: rgba(15, 16, 20, 0.9); border: 1px solid rgba(255,255,255,0.2); color: #fff;
    box-shadow: 0 2px 8px rgba(0,0,0,0.35);
  }
  .resize-handle { right: -8px; bottom: -8px; width: 18px; height: 18px; border-radius: 50%; cursor: nwse-resize; background: var(--accent); border-color: var(--accent); }
  .resize-handle::after { content: ''; width: 7px; height: 7px; border-left: 1.5px solid #1a0d09; border-top: 1.5px solid #1a0d09; transform: rotate(45deg); }
  .rotate-handle { left: 50%; bottom: -32px; width: 24px; height: 24px; margin-left: -12px; border-radius: 50%; cursor: grab; }
  .rotate-handle:hover { background: var(--accent); color: #1a0d09; border-color: var(--accent); }
  @media (max-width: 760px), (pointer: coarse) {
    .obj-tool { width: 32px; height: 32px; }
    .resize-handle { width: 26px; height: 26px; right: -13px; bottom: -13px; }
    .rotate-handle { width: 32px; height: 32px; bottom: -42px; margin-left: -16px; }
    .object-tools { top: 2px; right: 2px; }
  }
</style>
