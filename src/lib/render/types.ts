// Shared domain types for the collage editor.
// Keeping these separate avoids circular imports between state, layouts and renderer.

export type CollageSection = 'layout' | 'style' | 'background' | 'gif' | 'elements';
export type LayoutMode = 'structured' | 'freeform';
export type TextFontId = 'inter' | 'caveat' | 'russo' | 'playfair' | 'pacifico' | 'bebas';
export type TextAlign = 'left' | 'center' | 'right';
export type CellShape = 'rect' | 'circle' | 'ellipse' | 'hexagon' | 'diamond' | 'star';
export type FigureKind = 'circle' | 'ellipse' | 'pyramid' | 'hexagon' | 'honeycomb' | 'diamonds' | 'stars';
export type AspectRatio = '1:1' | '4:5' | '16:9' | '9:16';
export type BackgroundType = 'color' | 'pattern' | 'image' | 'transparent';
export type ImageFit = 'cover' | 'contain' | 'stretch';
export type PatternKind =
  | 'dots' | 'grid' | 'grid-bold' | 'diagonal' | 'diagonal-cross' | 'chevron'
  | 'waves' | 'crosses' | 'plus-grid' | 'triangles' | 'hexagons' | 'circles'
  | 'dashes' | 'confetti';

export interface SelectedImage {
  id: string;
  file: File;
  path: string;
  name: string;
  thumbUrl: string;
  isGif: boolean;
}

export interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
  shape?: CellShape;
}

export interface CellTransform {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

/** Freeform photo rectangle. All values are normalized to the canvas. */
export interface FreeformItem {
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
}

export interface TextItem {
  id: string;
  text: string;
  /** Center of the text block, normalized to the canvas. */
  x: number;
  y: number;
  /** Font size in design pixels on a 1024px-wide canvas. */
  size: number;
  font: TextFontId;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  background: string;
  padding: number;
  rotation: number;
  opacity: number;
  align: TextAlign;
  bold: boolean;
  italic: boolean;
  shadow: boolean;
}

export interface StickerItem {
  id: string;
  /** Twemoji codepoint filename without the .svg suffix. */
  sticker: string;
  x: number;
  y: number;
  /** Width and height in design pixels on a 1024px-wide canvas. */
  size: number;
  rotation: number;
  opacity: number;
}

export interface ObjectRef {
  kind: 'text' | 'sticker';
  id: string;
}

export interface BackgroundSettings {
  type: BackgroundType;
  color: string;
  pattern: PatternKind;
  patternColor: string;
  patternScale: number;
  image: SelectedImage | null;
  imageFit: ImageFit;
  imageBackdrop: string;
}

export interface CollageSettings {
  layoutMode: LayoutMode;
  columns: number;
  rows: number;
  gap: number;
  padding: number;
  aspectRatio: AspectRatio;
  background: BackgroundSettings;
  outputWidth: number;
  layout: Cell[] | null;
  activeFigure: FigureKind | null;
  figurePhotoCount: number;
  figureScale: number;

  borderWidth: number;
  borderColor: string;
  borderRadius: number;
  shadowIntensity: number;
}

export interface HistorySnapshot {
  collage: CollageSettings;
  images: SelectedImage[];
  rotations: number[];
  transforms: CellTransform[];
  freeform: FreeformItem[];
  texts: TextItem[];
  stickers: StickerItem[];
  projectName: string;
}

export interface GifOptions {
  width: number;
  fps: number;
  durationMs: number;
}

export type ToastType = 'info' | 'success' | 'error';

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
  actionLabel?: string;
  action?: () => void;
}
