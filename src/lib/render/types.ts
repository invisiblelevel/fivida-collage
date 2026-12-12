// Shared domain types for the collage editor.
// Keeping these separate avoids circular imports between state, layouts and renderer.

export type CollageSection = 'layout' | 'style' | 'background' | 'gif';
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
