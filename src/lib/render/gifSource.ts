/**
 * Animated GIF decoding through WebCodecs ImageDecoder.
 * WebView2 (Chromium) supports it; on older runtimes we return null and the
 * app falls back to the first frame, with a clear message in the GIF panel.
 */
export class GifSource {
  file: File;
  decoder: ImageDecoder | null = null;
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
    if (typeof ImageDecoder === 'undefined') return null;
    try {
      const supported = await ImageDecoder.isTypeSupported('image/gif');
      if (!supported) return null;
      const source = new GifSource(file);
      await source.init();
      return source;
    } catch {
      return null;
    }
  }

  private async init() {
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

  async frameAt(timeMs: number): Promise<VideoFrame | null> {
    if (!this.animated || !this.decoder) return null;
    try {
      const index = this.frameIndexAt(timeMs);
      const { image } = await this.decoder.decode({ frameIndex: index, completeFramesOnly: true });
      return image;
    } catch {
      return null;
    }
  }

  close() {
    try { this.decoder?.close(); } catch { /* already closed */ }
    this.decoder = null;
    this.data = null;
  }
}
