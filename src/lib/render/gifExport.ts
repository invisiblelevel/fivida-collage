import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import type { GifSource } from './gifSource.js';
import { ImageBank, renderFrame, type RenderInput } from './renderer.js';

export interface GifExportOptions {
  width: number;
  height: number;
  fps: number;
  durationMs: number;
  gifSources: Map<string, GifSource>;
  onProgress?: (progress: number, message?: string) => void;
  signal?: AbortSignal;
}

/**
 * Renders every animation frame and encodes a looping GIF.
 * One frame is kept in memory at a time: decoded GIF frames are closed after
 * drawing, so four GIFs do not balloon into gigabytes of RGBA buffers.
 */
export async function exportAnimatedGif(
  input: RenderInput,
  bank: ImageBank,
  options: GifExportOptions,
): Promise<Uint8Array> {
  const width = Math.max(64, Math.round(options.width));
  const height = Math.max(64, Math.round(options.height));
  const fps = Math.max(4, Math.min(20, options.fps));
  const duration = Math.max(500, Math.min(8000, options.durationMs));
  const frames = Math.max(2, Math.min(160, Math.round((duration / 1000) * fps)));
  const delay = Math.round(1000 / fps);
  const gifBackdrop = input.collage.background.type === 'transparent' ? '#ffffff' : undefined;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No 2D context for GIF export');

  const encoder = GIFEncoder();
  for (let i = 0; i < frames; i++) {
    if (options.signal?.aborted) throw new Error('aborted');
    ctx.clearRect(0, 0, width, height);
    const timeMs = (i / fps) * 1000;
    await renderFrame(ctx, input, bank, {
      width,
      height,
      timeMs,
      animateGif: true,
      gifSources: options.gifSources,
      gifBackdrop,
    });
    const { data } = ctx.getImageData(0, 0, width, height);
    const palette = quantize(data, 256, { format: 'rgb565' });
    const index = applyPalette(data, palette, 'rgb565');
    encoder.writeFrame(index, width, height, {
      palette,
      delay,
      repeat: i === 0 ? 0 : undefined,
    });
    options.onProgress?.((i + 1) / frames);
    // Let the UI paint the progress bar.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  encoder.finish();
  return encoder.bytes();
}
