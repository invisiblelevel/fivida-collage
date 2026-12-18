import type { TextItem, TextFontId } from './types.js';

export interface FontDef {
  id: TextFontId;
  /** CSS family name, also used by the @font-face rules in app.css. */
  family: string;
  cssUrl: string;
  weight: string;
  labelKey: string;
}

export const TEXT_FONTS: FontDef[] = [
  { id: 'inter', family: 'Inter', cssUrl: '/fonts/Inter-Bold.woff2', weight: '400 700', labelKey: 'elements.fontClean' },
  { id: 'caveat', family: 'Caveat', cssUrl: '/fonts/Caveat.ttf', weight: '400 700', labelKey: 'elements.fontHand' },
  { id: 'russo', family: 'Russo One', cssUrl: '/fonts/RussoOne-Regular.ttf', weight: '400', labelKey: 'elements.fontPoster' },
  { id: 'playfair', family: 'Playfair Display', cssUrl: '/fonts/PlayfairDisplay.ttf', weight: '400 900', labelKey: 'elements.fontElegant' },
  { id: 'pacifico', family: 'Pacifico', cssUrl: '/fonts/Pacifico-Regular.ttf', weight: '400', labelKey: 'elements.fontScript' },
  { id: 'bebas', family: 'Bebas Neue', cssUrl: '/fonts/BebasNeue-Regular.ttf', weight: '400', labelKey: 'elements.fontCondensed' },
];

const FALLBACK = '"Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans", "DejaVu Sans", sans-serif';
const loaded = new Map<string, Promise<void>>();

export function fontFamily(id: TextFontId): string {
  return TEXT_FONTS.find((font) => font.id === id)?.family ?? 'Inter';
}

export function fontStack(id: TextFontId): string {
  return `"${fontFamily(id)}", ${FALLBACK}`;
}

export function fontCss(item: Pick<TextItem, 'font' | 'bold' | 'italic'>, size: number): string {
  const weight = item.bold ? 700 : 400;
  return `${item.italic ? 'italic ' : ''}${weight} ${size}px ${fontStack(item.font)}`;
}

/** Make sure the web font needed by the canvas is actually available. */
export function ensureFont(id: TextFontId): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return Promise.resolve();
  const family = fontFamily(id);
  const existing = loaded.get(family);
  if (existing) return existing;
  const promise = document.fonts.load(`600 32px "${family}"`).then(() => undefined).catch(() => undefined);
  loaded.set(family, promise);
  return promise;
}

export async function ensureTextFonts(items: Pick<TextItem, 'font'>[]) {
  await Promise.all(Array.from(new Set(items.map((item) => item.font))).map((font) => ensureFont(font)));
}

export function textLines(text: string): string[] {
  const lines = text.replace(/\r/g, '').split('\n');
  return lines.length ? lines : [''];
}

let measureContext: CanvasRenderingContext2D | null = null;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!measureContext) {
    const canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 8;
    measureContext = canvas.getContext('2d');
  }
  return measureContext;
}

/** Dimensions in design pixels (the collage is measured on a 1024px-wide canvas). */
export function measureTextItem(item: TextItem): { width: number; height: number } {
  const ctx = getMeasureContext();
  const lines = textLines(item.text);
  const stroke = Math.max(0, item.strokeWidth);
  if (!ctx) {
    return { width: Math.max(1, item.size * Math.max(...lines.map((line) => line.length)) * 0.6 + item.padding * 2 + stroke), height: lines.length * item.size * 1.2 + item.padding * 2 + stroke };
  }
  ctx.font = fontCss(item, item.size);
  const widths = lines.map((line) => ctx!.measureText(line || ' ').width);
  return {
    width: Math.max(1, Math.max(...widths) + item.padding * 2 + stroke),
    height: Math.max(1, lines.length * item.size * 1.2 + item.padding * 2 + stroke),
  };
}

export function drawTextItem(
  ctx: CanvasRenderingContext2D,
  item: TextItem,
  W: number,
  H: number,
  scale: number,
) {
  if (!item.text.trim()) return;
  const size = item.size * scale;
  if (size <= 0) return;
  const lines = textLines(item.text);
  const font = fontCss(item, size);
  const lineHeight = size * 1.2;
  const pad = item.padding * scale;
  const stroke = Math.max(0, item.strokeWidth * scale);
  const measure = getMeasureContext();
  if (measure) measure.font = font;
  const widths = lines.map((line) => measure ? measure.measureText(line || ' ').width : (line.length * size * 0.6));
  const textW = Math.max(...widths);
  const boxW = textW + pad * 2 + stroke;
  const boxH = lines.length * lineHeight + pad * 2 + stroke;

  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, item.opacity));
  ctx.translate(item.x * W, item.y * H);
  ctx.rotate((item.rotation * Math.PI) / 180);
  ctx.font = font;
  ctx.textBaseline = 'middle';

  if (item.shadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
    ctx.shadowBlur = size * 0.12;
    ctx.shadowOffsetY = size * 0.06;
  }

  if (item.background && item.background !== 'transparent') {
    ctx.fillStyle = item.background;
    roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, Math.min(boxW, boxH) * 0.14);
    ctx.fill();
  }

  ctx.textAlign = item.align;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const y = -boxH / 2 + pad + stroke / 2 + lineHeight * (i + 0.5);
    let x = 0;
    if (item.align === 'left') x = -boxW / 2 + pad + stroke / 2;
    else if (item.align === 'right') x = boxW / 2 - pad - stroke / 2;
    if (stroke > 0) {
      ctx.lineWidth = stroke;
      ctx.strokeStyle = item.strokeColor;
      ctx.strokeText(line, x, y);
    }
    ctx.fillStyle = item.color;
    ctx.fillText(line, x, y);
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
