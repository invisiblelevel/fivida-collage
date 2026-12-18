import type {
  BackgroundSettings,
  CellShape,
  CellTransform,
  CollageSettings,
  FreeformItem,
  SelectedImage,
  StickerItem,
  TextItem,
} from './types.js';
import { cellsForCollage } from './layouts.js';
import { computeCellRects, type CellRect } from './geometry.js';
import { getPatternSVG } from '$lib/patterns/patterns.js';
import type { GifSource } from './gifSource.js';
import { drawTextItem, ensureTextFonts } from './text.js';
import { drawStickerItem, loadSticker, preloadStickers } from './stickers.js';

export interface RenderOptions {
  width: number;
  height: number;
  timeMs?: number;
  animateGif?: boolean;
  gifSources?: Map<string, GifSource>;
  /** Used by GIF export: transparent backgrounds need an opaque mat. */
  gifBackdrop?: string;
}

export interface RenderInput {
  collage: CollageSettings;
  images: SelectedImage[];
  rotations: number[];
  transforms: CellTransform[];
  freeform?: FreeformItem[];
  texts?: TextItem[];
  stickers?: StickerItem[];
}

/** Decoded images, keyed by stable image id. */
export class ImageBank {
  private bitmaps = new Map<string, ImageBitmap>();
  private loading = new Map<string, Promise<ImageBitmap | null>>();

  get(id: string): ImageBitmap | null {
    return this.bitmaps.get(id) ?? null;
  }

  async load(image: SelectedImage): Promise<ImageBitmap | null> {
    const existing = this.bitmaps.get(image.id);
    if (existing) return existing;
    const pending = this.loading.get(image.id);
    if (pending) return pending;
    const promise = this.decode(image);
    this.loading.set(image.id, promise);
    const result = await promise;
    this.loading.delete(image.id);
    if (result) this.bitmaps.set(image.id, result);
    return result;
  }

  private async decode(image: SelectedImage): Promise<ImageBitmap | null> {
    try {
      let bitmap = await createImageBitmap(image.file);
      const max = 4096;
      if (Math.max(bitmap.width, bitmap.height) > max) {
        const ratio = max / Math.max(bitmap.width, bitmap.height);
        const resized = await createImageBitmap(bitmap, {
          resizeWidth: Math.round(bitmap.width * ratio),
          resizeHeight: Math.round(bitmap.height * ratio),
          resizeQuality: 'high',
        });
        bitmap.close();
        bitmap = resized;
      }
      return bitmap;
    } catch {
      return null;
    }
  }

  async ensure(images: SelectedImage[]) {
    await Promise.all(images.map((image) => this.load(image)));
  }

  prune(ids: Set<string>) {
    for (const [id, bitmap] of this.bitmaps) {
      if (!ids.has(id)) {
        bitmap.close();
        this.bitmaps.delete(id);
      }
    }
  }

  clear() {
    this.bitmaps.forEach((bitmap) => bitmap.close());
    this.bitmaps.clear();
  }
}

const patternCache = new Map<string, HTMLCanvasElement>();

async function svgToImage(svg: string): Promise<HTMLImageElement> {
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    // The decoded image retains its data; the URL is safe to release.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

async function getPatternTile(bg: BackgroundSettings, W: number): Promise<HTMLCanvasElement | null> {
  const scale = W / 1024;
  const tileSize = Math.max(12, Math.round(100 * bg.patternScale * scale));
  const key = `${bg.pattern}|${bg.patternColor}|${tileSize}`;
  const cached = patternCache.get(key);
  if (cached) return cached;
  try {
    const img = await svgToImage(getPatternSVG(bg.pattern, bg.patternColor));
    const canvas = document.createElement('canvas');
    canvas.width = tileSize;
    canvas.height = tileSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, tileSize, tileSize);
    if (patternCache.size > 40) {
      const first = patternCache.keys().next().value;
      if (first) patternCache.delete(first);
    }
    patternCache.set(key, canvas);
    return canvas;
  } catch {
    return null;
  }
}

function sourceSize(source: CanvasImageSource): { width: number; height: number } {
  if (typeof VideoFrame !== 'undefined' && source instanceof VideoFrame) {
    return { width: source.displayWidth, height: source.displayHeight };
  }
  if (source instanceof ImageBitmap) {
    return { width: source.width, height: source.height };
  }
  const img = source as HTMLImageElement;
  return { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function ellipsePath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.closePath();
}

function hexagonPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = cx + (w / 2) * Math.cos(a);
    const py = cy + (h / 2) * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function diamondPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rOuter = Math.min(w, h) / 2;
  const rInner = rOuter * 0.38;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = cx + r * Math.cos(a);
    const py = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function applyShapePath(
  ctx: CanvasRenderingContext2D,
  shape: CellShape,
  x: number, y: number, w: number, h: number, radius: number,
) {
  if (shape === 'rect') roundRectPath(ctx, x, y, w, h, radius);
  else if (shape === 'hexagon') hexagonPath(ctx, x, y, w, h);
  else if (shape === 'diamond') diamondPath(ctx, x, y, w, h);
  else if (shape === 'star') starPath(ctx, x, y, w, h);
  else ellipsePath(ctx, x, y, w, h);
}

function drawCoverRaw(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  dx: number, dy: number, dw: number, dh: number,
  transform: CellTransform,
) {
  const { width: sw, height: sh } = sourceSize(source);
  if (!sw || !sh) return;
  const imgAspect = sw / sh;
  const cellAspect = dw / dh;
  let cropW: number;
  let cropH: number;
  if (imgAspect > cellAspect) {
    cropH = sh;
    cropW = sh * cellAspect;
  } else {
    cropW = sw;
    cropH = sw / cellAspect;
  }
  const zoom = Math.max(1, Math.min(4, transform.zoom || 1));
  cropW /= zoom;
  cropH /= zoom;
  const freeX = Math.max(0, (sw - cropW) / 2);
  const freeY = Math.max(0, (sh - cropH) / 2);
  const offsetX = Math.max(-1, Math.min(1, transform.offsetX || 0));
  const offsetY = Math.max(-1, Math.min(1, transform.offsetY || 0));
  const sx = freeX + offsetX * freeX;
  const sy = freeY + offsetY * freeY;
  ctx.drawImage(source, sx, sy, cropW, cropH, dx, dy, dw, dh);
}

function drawCoverRotated(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  dx: number, dy: number, dw: number, dh: number,
  angleDeg: number,
  transform: CellTransform,
) {
  if (!angleDeg) {
    drawCoverRaw(ctx, source, dx, dy, dw, dh, transform);
    return;
  }
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const scale = Math.max((dw * cos + dh * sin) / dw, (dw * sin + dh * cos) / dh);
  const scaledW = dw * scale;
  const scaledH = dh * scale;
  ctx.save();
  ctx.translate(dx + dw / 2, dy + dh / 2);
  ctx.rotate(rad);
  drawCoverRaw(ctx, source, -scaledW / 2, -scaledH / 2, scaledW, scaledH, transform);
  ctx.restore();
}

function drawCellPhoto(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  x: number, y: number, w: number, h: number,
  shape: CellShape,
  radius: number,
  angle: number,
  transform: CellTransform,
) {
  ctx.save();
  applyShapePath(ctx, shape, x, y, w, h, radius);
  ctx.clip();
  drawCoverRotated(ctx, source, x, y, w, h, angle, transform);
  ctx.restore();
}

async function drawBackground(
  ctx: CanvasRenderingContext2D,
  bg: BackgroundSettings,
  W: number,
  H: number,
  bank: ImageBank,
  gifBackdrop?: string,
) {
  if (bg.type === 'transparent') {
    if (gifBackdrop) {
      ctx.fillStyle = gifBackdrop;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.clearRect(0, 0, W, H);
    }
    return;
  }
  if (bg.type === 'color') {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  if (bg.type === 'pattern') {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, W, H);
    const tile = await getPatternTile(bg, W);
    if (tile) {
      const pattern = ctx.createPattern(tile, 'repeat');
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, W, H);
      }
    }
    return;
  }
  if (bg.type === 'image') {
    ctx.fillStyle = bg.imageBackdrop;
    ctx.fillRect(0, 0, W, H);
    if (!bg.image) return;
    const bitmap = await bank.load(bg.image);
    if (!bitmap) return;
    if (bg.imageFit === 'stretch') {
      ctx.drawImage(bitmap, 0, 0, W, H);
      return;
    }
    const { width: iw, height: ih } = sourceSize(bitmap);
    const imgAspect = iw / ih;
    const canvasAspect = W / H;
    let dw = W;
    let dh = H;
    let dx = 0;
    let dy = 0;
    if (bg.imageFit === 'contain') {
      if (imgAspect > canvasAspect) {
        dh = W / imgAspect;
        dy = (H - dh) / 2;
      } else {
        dw = H * imgAspect;
        dx = (W - dw) / 2;
      }
      ctx.drawImage(bitmap, dx, dy, dw, dh);
    } else {
      // cover
      let sx = 0;
      let sy = 0;
      let sw = iw;
      let sh = ih;
      if (imgAspect > canvasAspect) {
        sw = ih * canvasAspect;
        sx = (iw - sw) / 2;
      } else {
        sh = iw / canvasAspect;
        sy = (ih - sh) / 2;
      }
      ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, W, H);
    }
  }
}

/** Freeform photos are rendered as whole cards, so the border, radius and shadow rotate with the photo. */
async function drawFreeformLayer(
  ctx: CanvasRenderingContext2D,
  input: RenderInput,
  bank: ImageBank,
  options: RenderOptions,
  scale: number,
) {
  const { width: W, height: H } = options;
  const { collage, images, rotations, transforms } = input;
  const items = input.freeform ?? [];
  const ordered = items
    .map((item, index) => ({ item, index }))
    .filter((entry) => images[entry.index])
    .sort((a, b) => (a.item.z - b.item.z) || (a.index - b.index));
  const borderW = collage.borderWidth * scale;
  const shadowIntensity = collage.shadowIntensity;
  const shadowAlpha = (shadowIntensity / 100) * 0.55;
  const shadowBlur = (shadowIntensity / 100) * 34 * scale;
  const shadowOffsetY = (shadowIntensity / 100) * 12 * scale;

  for (const { item, index } of ordered) {
    const image = images[index];
    if (!image) continue;
    let source: CanvasImageSource | null = null;
    let gifFrame: VideoFrame | ImageBitmap | null = null;
    const gifSource = options.gifSources?.get(image.id);
    if (options.animateGif && gifSource?.animated) {
      gifFrame = await gifSource.frameAt(options.timeMs ?? 0);
      if (gifFrame) source = gifFrame;
    }
    if (!source) source = bank.get(image.id) ?? await bank.load(image);
    if (!source) continue;

    const x = item.x * W;
    const y = item.y * H;
    const w = Math.max(1, item.w * W);
    const h = Math.max(1, item.h * H);
    const radius = Math.max(0, Math.min(collage.borderRadius * scale, Math.min(w, h) / 2));
    const transform = transforms[index] ?? { zoom: 1, offsetX: 0, offsetY: 0 };
    const angle = rotations[index] ?? 0;

    try {
      const temp = document.createElement('canvas');
      const tw = Math.max(1, Math.ceil(w));
      const th = Math.max(1, Math.ceil(h));
      temp.width = tw;
      temp.height = th;
      const tctx = temp.getContext('2d');
      if (!tctx) continue;
      drawCellPhoto(tctx, source, 0, 0, tw, th, 'rect', radius, 0, transform);
      if (borderW > 0) {
        tctx.save();
        tctx.strokeStyle = collage.borderColor;
        tctx.lineWidth = borderW;
        roundRectPath(
          tctx,
          borderW / 2,
          borderW / 2,
          Math.max(0, tw - borderW),
          Math.max(0, th - borderW),
          Math.max(0, radius - borderW / 2),
        );
        tctx.stroke();
        tctx.restore();
      }
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate((angle * Math.PI) / 180);
      if (shadowIntensity > 0) {
        ctx.shadowColor = `rgba(0,0,0,${shadowAlpha})`;
        ctx.shadowBlur = shadowBlur;
        ctx.shadowOffsetY = shadowOffsetY;
      }
      ctx.drawImage(temp, -w / 2, -h / 2, w, h);
      ctx.restore();
    } finally {
      gifFrame?.close();
    }
  }
}

/** Draw one complete collage frame into an existing 2D context. */
export async function renderFrame(
  ctx: CanvasRenderingContext2D,
  input: RenderInput,
  bank: ImageBank,
  options: RenderOptions,
): Promise<CellRect[]> {
  const { width: W, height: H } = options;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const { collage, images, rotations, transforms } = input;
  const cells = computeCellRects(cellsForCollage(collage), collage, W, H);
  const scale = W / 1024;

  await drawBackground(ctx, collage.background, W, H, bank, options.gifBackdrop);

  const gap = collage.gap * scale;
  const padding = collage.padding * scale;
  void gap; void padding;

  const borderW = collage.borderWidth * scale;
  const radius = collage.borderRadius * scale;
  const shadowIntensity = collage.shadowIntensity;
  const shadowAlpha = (shadowIntensity / 100) * 0.55;
  const shadowBlur = (shadowIntensity / 100) * 34 * scale;
  const shadowOffsetY = (shadowIntensity / 100) * 12 * scale;

  if (collage.layoutMode !== 'freeform') {
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    const image = images[i];
    if (!image) continue;

    let source: CanvasImageSource | null = null;
    let gifFrame: VideoFrame | ImageBitmap | null = null;
    const gifSource = options.gifSources?.get(image.id);
    if (options.animateGif && gifSource?.animated) {
      gifFrame = await gifSource.frameAt(options.timeMs ?? 0);
      if (gifFrame) source = gifFrame;
    }
    if (!source) source = bank.get(image.id) ?? await bank.load(image);
    if (!source) continue;

    const angle = rotations[i] ?? 0;
    const transform = transforms[i] ?? { zoom: 1, offsetX: 0, offsetY: 0 };
    const shape = cell.shape;

    try {
      if (shadowIntensity > 0) {
        const cw = Math.max(1, Math.ceil(cell.w));
        const ch = Math.max(1, Math.ceil(cell.h));
        const temp = document.createElement('canvas');
        temp.width = cw;
        temp.height = ch;
        const tctx = temp.getContext('2d');
        if (tctx) {
          const tempScale = cw / cell.w;
          drawCellPhoto(tctx, source, 0, 0, cw, ch, shape, radius * tempScale, angle, transform);
          ctx.save();
          ctx.shadowColor = `rgba(0,0,0,${shadowAlpha})`;
          ctx.shadowBlur = shadowBlur;
          ctx.shadowOffsetY = shadowOffsetY;
          ctx.drawImage(temp, cell.x, cell.y, cell.w, cell.h);
          ctx.restore();
        }
      } else {
        drawCellPhoto(ctx, source, cell.x, cell.y, cell.w, cell.h, shape, radius, angle, transform);
      }

      if (borderW > 0) {
        ctx.save();
        ctx.strokeStyle = collage.borderColor;
        ctx.lineWidth = borderW;
        const half = borderW / 2;
        applyShapePath(
          ctx, shape,
          cell.x + half, cell.y + half,
          Math.max(0, cell.w - borderW),
          Math.max(0, cell.h - borderW),
          Math.max(0, radius - half),
        );
        ctx.stroke();
        ctx.restore();
      }
    } finally {
      gifFrame?.close();
    }
  }
  }

  if (collage.layoutMode === 'freeform') {
    await drawFreeformLayer(ctx, input, bank, options, scale);
  }

  const stickers = input.stickers ?? [];
  if (stickers.length) {
    await preloadStickers(stickers);
    for (const sticker of stickers) {
      drawStickerItem(ctx, sticker, await loadSticker(sticker.sticker), W, H, scale);
    }
  }

  const texts = input.texts ?? [];
  if (texts.length) {
    await ensureTextFonts(texts);
    for (const text of texts) drawTextItem(ctx, text, W, H, scale);
  }

  return cells;
}

export async function renderToCanvas(
  canvas: HTMLCanvasElement,
  input: RenderInput,
  bank: ImageBank,
  options: RenderOptions,
): Promise<CellRect[]> {
  if (canvas.width !== options.width) canvas.width = options.width;
  if (canvas.height !== options.height) canvas.height = options.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  ctx.clearRect(0, 0, options.width, options.height);
  return renderFrame(ctx, input, bank, options);
}
