import type { StickerItem } from './types.js';

export interface StickerCategory {
  id: string;
  labelKey: string;
  codes: string[];
}

/**
 * A curated offline pack of Twemoji SVGs. Categories keep the picker usable
 * without turning the app into a 200MB sticker browser.
 */
export const STICKER_CATEGORIES: StickerCategory[] = [
  {
    id: 'faces',
    labelKey: 'elements.catFaces',
    codes: ['1f600', '1f602', '1f60d', '1f60e', '1f929', '1f973', '1f970', '1f60a', '1f644', '1f62d', '1f621', '1f92c', '1f608', '1f47b', '1f916', '1f480', '1f921', '1f917', '1f914', '1f928', '1f440'],
  },
  {
    id: 'hearts',
    labelKey: 'elements.catHearts',
    codes: ['2764', '1f9e1', '1f49b', '1f49a', '1f499', '1f49c', '1f5a4', '1f496', '1f497', '1f498', '1f49d', '1f49e', '1f493'],
  },
  {
    id: 'party',
    labelKey: 'elements.catParty',
    codes: ['1f389', '1f38a', '1f381', '1f388', '1f386', '1f387', '1f942', '1f943', '1f974', '1f44f', '1f44c', '1f44d', '1f44b', '1f64c', '1f64f', '1f44a', '270c', '1f449', '1f448', '1f446', '1f447'],
  },
  {
    id: 'nature',
    labelKey: 'elements.catNature',
    codes: ['1f338', '1f33b', '1f337', '1f331', '1f340', '1f341', '1f342', '1f343', '1f335', '1f334', '1f490', '1f33f', '1f300', '1f308', '2600', '1f319', '1f31f', '2b50', '2728', '1f4ab'],
  },
  {
    id: 'symbols',
    labelKey: 'elements.catSymbols',
    codes: ['1f4af', '1f525', '1f4a5', '1f4a2', '1f4a4', '1f4a8', '1f3af', '2705', '274c', '2757', '2753', '1f4a1', '1f6a8', '1f6a9'],
  },
  {
    id: 'objects',
    labelKey: 'elements.catObjects',
    codes: ['1f4f8', '1f4f7', '1f3a5', '1f3ac', '1f3b5', '1f3b6', '1f3a4', '1f4cc', '1f4cd', '1f4dd', '270f', '1f4d6', '1f4f0', '1f4f1', '1f4bb', '1f3b2', '1f9e9', '1f4a3', '1f4c5', '1f4e3'],
  },
  {
    id: 'arrows',
    labelKey: 'elements.catArrows',
    codes: ['27a1', '2b05', '2b06', '2b07', '2197', '2198', '2199', '2196', '27b0'],
  },
];

export const ALL_STICKERS: string[] = STICKER_CATEGORIES.flatMap((category) => category.codes);

export function stickerUrl(code: string): string {
  return `/stickers/${code}.svg`;
}

const cache = new Map<string, Promise<HTMLImageElement | null>>();

export function loadSticker(code: string): Promise<HTMLImageElement | null> {
  const existing = cache.get(code);
  if (existing) return existing;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = stickerUrl(code);
  });
  cache.set(code, promise);
  return promise;
}

export async function preloadStickers(items: Pick<StickerItem, 'sticker'>[]) {
  await Promise.all(Array.from(new Set(items.map((item) => item.sticker))).map((code) => loadSticker(code)));
}

export function drawStickerItem(
  ctx: CanvasRenderingContext2D,
  item: StickerItem,
  image: HTMLImageElement | null,
  W: number,
  H: number,
  scale: number,
) {
  if (!image) return;
  const size = Math.max(1, item.size * scale);
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, item.opacity));
  ctx.translate(item.x * W, item.y * H);
  ctx.rotate((item.rotation * Math.PI) / 180);
  ctx.drawImage(image, -size / 2, -size / 2, size, size);
  ctx.restore();
}
