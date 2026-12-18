import type { AppState } from '$lib/state/appState.svelte.js';
import { ImageBank, renderToCanvas, type RenderInput } from '$lib/render/renderer.js';
import { exportAnimatedGif } from '$lib/render/gifExport.js';
import { copyBlob, dateStamp, safeFileName, saveBytes } from '$lib/platform.js';
import { t } from '$lib/i18n/index.js';

export function renderInputFrom(app: AppState): RenderInput {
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

export async function makeStaticBlob(
  app: AppState,
  width: number,
  mime: string,
  quality: number,
): Promise<Blob> {
  const height = Math.max(1, Math.round(width / app.currentAspect));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const bank = new ImageBank();
  const input = renderInputFrom(app);
  const bg = app.collage.background.image;
  await bank.ensure(bg ? [...input.images, bg] : input.images);
  await renderToCanvas(canvas, input, bank, {
    width,
    height,
    timeMs: 0,
    animateGif: true,
    gifSources: app.gifSources,
    gifBackdrop: mime === 'image/jpeg' && app.collage.background.type === 'transparent' ? '#ffffff' : undefined,
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
  if (!blob) throw new Error('Could not create image');
  return blob;
}

export async function copyCollage(app: AppState): Promise<boolean> {
  try {
    const blob = await makeStaticBlob(app, Math.min(app.collage.outputWidth, 4096), 'image/png', 1);
    const ok = await copyBlob(blob);
    if (ok) app.toast(t(app.locale, 'export.copied'), 'success');
    else app.toast(t(app.locale, 'export.copyFailed'), 'error');
    return ok;
  } catch (error) {
    app.toast(String(error), 'error');
    return false;
  }
}

export interface StaticSaveOptions {
  width: number;
  mime: string;
  quality: number;
  extension: string;
}

export async function saveStatic(app: AppState, options: StaticSaveOptions) {
  const blob = await makeStaticBlob(app, options.width, options.mime, options.quality);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const name = `${safeFileName(app.projectName, 'fivida-collage')}-${dateStamp()}.${options.extension}`;
  return saveBytes(bytes, name, [{ name: options.extension.toUpperCase(), extensions: [options.extension] }]);
}

export interface GifSaveOptions {
  width: number;
  fps: number;
  durationMs: number;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

export async function saveGif(app: AppState, options: GifSaveOptions) {
  const height = Math.max(1, Math.round(options.width / app.currentAspect));
  const bytes = await exportAnimatedGif(renderInputFrom(app), new ImageBank(), {
    width: options.width,
    height,
    fps: options.fps,
    durationMs: options.durationMs,
    gifSources: app.gifSources,
    onProgress: options.onProgress,
    signal: options.signal,
  });
  const name = `${safeFileName(app.projectName, 'fivida-collage')}-${dateStamp()}.gif`;
  return saveBytes(bytes, name, [{ name: 'GIF', extensions: ['gif'] }]);
}

export async function copyGif(app: AppState): Promise<boolean> {
  const width = Math.min(app.gifOptions.width, 1024);
  const height = Math.max(1, Math.round(width / app.currentAspect));
  const bytes = await exportAnimatedGif(renderInputFrom(app), new ImageBank(), {
    width,
    height,
    fps: app.gifOptions.fps,
    durationMs: app.gifOptions.durationMs,
    gifSources: app.gifSources,
  });
  return copyBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' }));
}
