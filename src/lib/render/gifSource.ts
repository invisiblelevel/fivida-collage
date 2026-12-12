import type { ParsedFrame } from 'gifuct-js';

type FrameSource = VideoFrame | ImageBitmap;

interface FallbackState {
  frames: ParsedFrame[];
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  patchCanvas: HTMLCanvasElement;
  patchCtx: CanvasRenderingContext2D;
  currentIndex: number;
  previousDisposal: number;
  previousRect: { left: number; top: number; width: number; height: number } | null;
  previousPixels: ImageData | null;
}

/**
 * Animated GIF decoding.
 *
 * Chromium/WebView2 uses WebCodecs ImageDecoder. WebKitGTK (Linux) does not
 * implement it, so we lazily fall back to gifuct-js: it parses patches and
 * composites only the frames we actually need. That keeps Linux builds and
 * older WebView2 runtimes usable without changing the rest of the renderer.
 */
export class GifSource {
  file: File;
  decoder: ImageDecoder | null = null;
  fallback: FallbackState | null = null;
  data: ArrayBuffer | null = null;
  frameCount = 0;
  durations: number[] = [];
  totalDuration = 0;
  width = 0;
  height = 0;
  animated = false;

  private constructor(file: File) {
    this.file = file;
  }

  static async create(file: File): Promise<GifSource | null> {
    const source = new GifSource(file);
    const forceFallback = typeof location !== 'undefined'
      && new URLSearchParams(location.search).get('gif-fallback') === '1';
    try {
      if (!forceFallback && typeof ImageDecoder !== 'undefined' && await ImageDecoder.isTypeSupported('image/gif')) {
        await source.initImageDecoder();
      } else {
        await source.initFallback();
      }
      return source;
    } catch {
      return null;
    }
  }

  private async initImageDecoder() {
    this.data = await this.file.arrayBuffer();
    this.decoder = new ImageDecoder({
      data: this.data,
      type: 'image/gif',
      preferAnimation: true,
    });
    await this.decoder.completed;
    await this.decoder.tracks.ready;
    const track = this.decoder.tracks.selectedTrack;
    if (!track) throw new Error('No GIF track');
    this.frameCount = Math.max(1, track.frameCount);
    this.animated = Boolean(track.animated) && this.frameCount > 1;

    // Decode each frame once to collect accurate delays and dimensions.
    // Cap the metadata pass so a pathological GIF cannot stall the UI.
    const count = Math.min(this.frameCount, 120);
    for (let i = 0; i < count; i++) {
      const { image } = await this.decoder.decode({ frameIndex: i, completeFramesOnly: true });
      if (i === 0) {
        this.width = image.displayWidth;
        this.height = image.displayHeight;
      }
      const duration = image.duration && image.duration > 0 ? image.duration / 1000 : 100;
      this.durations.push(Math.max(20, Math.min(2000, duration)));
      image.close();
    }
    this.totalDuration = this.durations.reduce((sum, value) => sum + value, 0);
    if (this.totalDuration <= 0) this.totalDuration = 100;
  }

  private async initFallback() {
    this.data = await this.file.arrayBuffer();
    const { parseGIF, decompressFrames } = await import('gifuct-js');
    const gif = parseGIF(this.data);
    this.width = gif.lsd.width;
    this.height = gif.lsd.height;
    const frames = decompressFrames(gif, true).slice(0, 160);
    this.frameCount = frames.length;
    this.animated = this.frameCount > 1;
    this.durations = frames.map((frame) => Math.max(20, Math.min(2000, frame.delay || 100)));
    this.totalDuration = this.durations.reduce((sum, value) => sum + value, 0) || 100;

    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No 2D context for GIF fallback');
    const patchCanvas = document.createElement('canvas');
    const patchCtx = patchCanvas.getContext('2d');
    if (!patchCtx) throw new Error('No 2D context for GIF patch');
    this.fallback = {
      frames,
      canvas,
      ctx,
      patchCanvas,
      patchCtx,
      currentIndex: -1,
      previousDisposal: 0,
      previousRect: null,
      previousPixels: null,
    };
  }

  frameIndexAt(timeMs: number): number {
    if (this.durations.length === 0) return 0;
    const t = ((timeMs % this.totalDuration) + this.totalDuration) % this.totalDuration;
    let cursor = 0;
    for (let i = 0; i < this.durations.length; i++) {
      cursor += this.durations[i];
      if (t < cursor) return i;
    }
    return this.durations.length - 1;
  }

  async frameAt(timeMs: number): Promise<FrameSource | null> {
    if (!this.animated) return null;
    if (this.decoder) {
      try {
        const index = this.frameIndexAt(timeMs);
        const { image } = await this.decoder.decode({ frameIndex: index, completeFramesOnly: true });
        return image;
      } catch {
        return null;
      }
    }
    if (this.fallback) {
      return this.fallbackFrameAt(this.frameIndexAt(timeMs));
    }
    return null;
  }

  private async fallbackFrameAt(target: number): Promise<ImageBitmap | null> {
    const state = this.fallback;
    if (!state) return null;
    if (target < state.currentIndex) {
      state.ctx.clearRect(0, 0, this.width, this.height);
      state.currentIndex = -1;
      state.previousDisposal = 0;
      state.previousRect = null;
      state.previousPixels = null;
    }
    while (state.currentIndex < target) {
      const next = state.currentIndex + 1;
      const frame = state.frames[next];
      if (!frame) break;

      if (state.previousDisposal === 2 && state.previousRect) {
        state.ctx.clearRect(
          state.previousRect.left,
          state.previousRect.top,
          state.previousRect.width,
          state.previousRect.height,
        );
      } else if (state.previousDisposal === 3 && state.previousRect && state.previousPixels) {
        state.ctx.putImageData(state.previousPixels, state.previousRect.left, state.previousRect.top);
      }

      const { left, top, width, height } = frame.dims;
      if (width <= 0 || height <= 0) {
        state.currentIndex = next;
        continue;
      }

      // Save the area for disposal method 3 (restore to previous).
      state.previousPixels = state.ctx.getImageData(left, top, width, height);
      state.patchCanvas.width = width;
      state.patchCanvas.height = height;
      state.patchCtx.putImageData(new ImageData(frame.patch as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);
      state.ctx.drawImage(state.patchCanvas, left, top);

      state.previousRect = { left, top, width, height };
      state.previousDisposal = frame.disposalType;
      state.currentIndex = next;
    }
    return createImageBitmap(state.canvas);
  }

  close() {
    try { this.decoder?.close(); } catch { /* already closed */ }
    this.decoder = null;
    this.data = null;
    if (this.fallback) {
      this.fallback.frames = [];
      this.fallback.canvas.width = 1;
      this.fallback.canvas.height = 1;
      this.fallback = null;
    }
  }
}
