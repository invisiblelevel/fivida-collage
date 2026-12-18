import { getContext, setContext } from 'svelte';
import { getInitialLocale, saveLocale, type Locale } from '$lib/i18n/index.js';
import { STYLE_PRESETS } from './stylePresets.js';
import {
  buildGridCells,
  cellsForCollage,
  clampFigureCount,
  figureCells,
  type LayoutPreset,
} from '$lib/render/layouts.js';
import type {
  AspectRatio,
  BackgroundSettings,
  Cell,
  CellTransform,
  CollageSection,
  CollageSettings,
  FigureKind,
  FreeformItem,
  GifOptions,
  HistorySnapshot,
  ObjectRef,
  SelectedImage,
  StickerItem,
  TextAlign,
  TextFontId,
  TextItem,
  Toast,
  ToastType,
} from '$lib/render/types.js';
import { GifSource } from '$lib/render/gifSource.js';
import { defaultCollage } from '$lib/render/defaults.js';
import { setWebviewZoom } from '$lib/platform.js';

const uid = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

const defaultTransform = (): CellTransform => ({ zoom: 1, offsetX: 0, offsetY: 0 });

function cloneCollage(source: CollageSettings): CollageSettings {
  return {
    ...source,
    layout: source.layout ? source.layout.map((cell) => ({ ...cell })) : null,
    background: {
      ...source.background,
      image: source.background.image
        ? { ...source.background.image }
        : null,
    },
  };
}

export class AppState {
  activeSection = $state<CollageSection>('layout');
  locale = $state<Locale>(getInitialLocale());
  viewZoom = $state(1);
  theme = $state<'dark' | 'light'>('dark');
  uiScale = $state(1);
  uiScaleSetting = $state<number | 'auto'>('auto');

  // Modals and menus
  showExport = $state(false);
  exportPreferred = $state<'png' | 'jpeg' | 'webp' | 'gif'>('png');
  showAbout = $state(false);
  showSupport = $state(false);
  confirmState = $state<null | {
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel: string;
    secondaryLabel?: string;
    onSecondary?: () => void | Promise<void>;
    danger?: boolean;
    onConfirm: () => void | Promise<void>;
  }>(null);

  // Project
  projectName = $state('');
  projectPath = $state('');
  dirty = $state(false);
  hasAutosave = $state(false);
  lastSavedAt = $state<Date | null>(null);

  // Collage data
  collageImages = $state<SelectedImage[]>([]);
  collageRotations = $state<number[]>([]);
  collageTransforms = $state<CellTransform[]>([]);
  selectedIndex = $state<number | null>(null);
  cropIndex = $state<number | null>(null);
  freeformItems = $state<FreeformItem[]>([]);
  textItems = $state<TextItem[]>([]);
  stickerItems = $state<StickerItem[]>([]);
  selectedObject = $state<ObjectRef | null>(null);

  collage = $state<CollageSettings>(defaultCollage());

  // History
  history = $state<HistorySnapshot[]>([]);
  historyIndex = $state(-1);
  maxHistory = 80;

  // GIF
  gifOptions = $state<GifOptions>({ width: 768, fps: 12, durationMs: 4000 });
  gifPlayback = $state(true);
  gifVersion = $state(0);
  gifError = $state('');
  gifSources = new Map<string, GifSource>();
  private gifSyncSeq = 0;

  // Toasts
  toasts = $state<Toast[]>([]);
  private toastSeq = 0;

  constructor() {
    this.pushHistory(false);
  }

  // ---------- History ----------
  pushHistory(markDirty = true) {
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }
    const snapshot: HistorySnapshot = {
      collage: cloneCollage(this.collage),
      images: [...this.collageImages],
      rotations: [...this.collageRotations],
      transforms: this.collageTransforms.map((t) => ({ ...t })),
      freeform: this.freeformItems.map((item) => ({ ...item })),
      texts: this.textItems.map((item) => ({ ...item })),
      stickers: this.stickerItems.map((item) => ({ ...item })),
      projectName: this.projectName,
    };
    this.history.push(snapshot);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
    this.historyIndex = this.history.length - 1;
    if (markDirty) this.dirty = true;
  }

  commitHistory() {
    this.pushHistory(true);
  }

  undo() {
    if (this.historyIndex > 0) {
      this.historyIndex--;
      this.restoreHistory();
    }
  }

  redo() {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++;
      this.restoreHistory();
    }
  }

  restoreHistory() {
    const snap = this.history[this.historyIndex];
    if (!snap) return;
    this.collage = cloneCollage(snap.collage);
    this.collageImages = [...snap.images];
    this.collageRotations = [...snap.rotations];
    this.collageTransforms = snap.transforms.map((t) => ({ ...t }));
    this.freeformItems = snap.freeform.map((item) => ({ ...item }));
    this.textItems = snap.texts.map((item) => ({ ...item }));
    this.stickerItems = snap.stickers.map((item) => ({ ...item }));
    this.projectName = snap.projectName;
    this.selectedIndex = null;
    this.cropIndex = null;
    this.selectedObject = null;
    if (this.collage.layoutMode === 'freeform') this.ensureFreeformItems();
    this.dirty = true;
    this.syncGifs();
  }

  get canUndo() { return this.historyIndex > 0; }
  get canRedo() { return this.historyIndex < this.history.length - 1; }

  // ---------- UI ----------
  setSection(section: CollageSection) { this.activeSection = section; }
  openAbout() { this.showAbout = true; }
  closeAbout() { this.showAbout = false; this.showSupport = false; }
  openSupport() { this.showSupport = true; }
  closeSupport() { this.showSupport = false; }
  setLocale(locale: Locale) { this.locale = locale; saveLocale(locale); }

  initLocale() {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('fivida.locale');
      if (saved === 'ru' || saved === 'en' || saved === 'zh') return;
    }
    const mapped = (typeof navigator !== 'undefined' && navigator.language)
      ? (navigator.language.toLowerCase().startsWith('zh') ? 'zh'
        : navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en')
      : 'ru';
    this.locale = mapped;
    saveLocale(mapped);
  }

  initTheme() {
    if (typeof localStorage === 'undefined') return;
    const saved = localStorage.getItem('fivida.theme');
    const theme = saved === 'light' ? 'light' : 'dark';
    this.setTheme(theme);
  }

  setTheme(theme: 'dark' | 'light') {
    this.theme = theme;
    if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme;
    if (typeof localStorage !== 'undefined') localStorage.setItem('fivida.theme', theme);
  }

  autoUiScale(): number {
    if (typeof window === 'undefined') return 1;
    const width = window.screen?.width || window.innerWidth || 1440;
    const height = window.screen?.height || window.innerHeight || 900;
    const raw = Math.min(width / 1600, height / 900);
    return Math.round(Math.max(1, Math.min(2, raw)) * 20) / 20;
  }

  initUiScale() {
    let setting: number | 'auto' = 'auto';
    try {
      const saved = localStorage.getItem('fivida.uiScale');
      if (saved === 'auto') setting = 'auto';
      else if (saved) {
        const value = Number(saved);
        if (Number.isFinite(value)) setting = Math.max(0.8, Math.min(2, value));
      }
    } catch { /* storage unavailable */ }
    this.applyUiScale(setting);
  }

  async applyUiScale(setting: number | 'auto') {
    this.uiScaleSetting = setting;
    this.uiScale = setting === 'auto' ? this.autoUiScale() : Math.max(0.8, Math.min(2, setting));
    if (typeof document === 'undefined') return;
    // CSS zoom is the fallback (browser, Android WebView). Desktop Tauri
    // uses native webview zoom, which also handles viewport units correctly.
    document.documentElement.style.setProperty('--ui-scale', String(this.uiScale));
    const native = await setWebviewZoom(this.uiScale);
    if (native) document.documentElement.style.removeProperty('--ui-scale');
    try { localStorage.setItem('fivida.uiScale', String(setting)); } catch { /* ignore */ }
  }

  setUiScale(setting: number | 'auto') {
    void this.applyUiScale(setting);
  }

  setViewZoom(level: number) {
    this.viewZoom = Math.max(0.25, Math.min(4, level));
  }

  zoomBy(delta: number) {
    this.setViewZoom(this.viewZoom + delta);
  }

  resetZoom() { this.viewZoom = 1; }

  setProjectName(name: string) {
    this.projectName = name.trim();
    this.pushHistory(true);
  }

  // ---------- Images ----------
  addImages(images: SelectedImage[]) {
    if (images.length === 0) return;
    const start = this.collageImages.length;
    this.collageImages = [...this.collageImages, ...images];
    this.collageRotations = [...this.collageRotations, ...images.map(() => 0)];
    this.collageTransforms = [...this.collageTransforms, ...images.map(defaultTransform)];
    if (this.collage.layoutMode === 'freeform') this.ensureFreeformItems();
    this.selectedIndex = start;
    this.selectedObject = null;
    this.pushHistory(true);
    this.syncGifs();
  }

  removeImage(index: number) {
    if (index < 0 || index >= this.collageImages.length) return;
    const removed = this.collageImages[index];
    this.collageImages = this.collageImages.filter((_, i) => i !== index);
    this.collageRotations = this.collageRotations.filter((_, i) => i !== index);
    this.collageTransforms = this.collageTransforms.filter((_, i) => i !== index);
    if (this.freeformItems.length > index) {
      this.freeformItems = this.freeformItems.filter((_, i) => i !== index);
    }
    if (this.selectedIndex === index) this.selectedIndex = this.collageImages.length ? Math.min(index, this.collageImages.length - 1) : null;
    else if (this.selectedIndex !== null && this.selectedIndex > index) this.selectedIndex--;
    if (this.cropIndex === index) this.cropIndex = null;
    else if (this.cropIndex !== null && this.cropIndex > index) this.cropIndex--;
    this.pushHistory(true);
    this.syncGifs();
    if (removed?.id) {
      this.gifSources.get(removed.id)?.close();
      this.gifSources.delete(removed.id);
    }
  }

  replaceImage(index: number, image: SelectedImage) {
    if (index < 0 || index >= this.collageImages.length) return;
    const arr = [...this.collageImages];
    arr[index] = image;
    this.collageImages = arr;
    const rot = [...this.collageRotations];
    rot[index] = 0;
    this.collageRotations = rot;
    const transforms = this.collageTransforms.map((t) => ({ ...t }));
    transforms[index] = defaultTransform();
    this.collageTransforms = transforms;
    this.pushHistory(true);
    this.syncGifs();
  }

  clearImages() {
    this.gifSources.forEach((source) => source.close());
    this.gifSources.clear();
    this.gifVersion++;
    this.collageImages = [];
    this.collageRotations = [];
    this.collageTransforms = [];
    this.freeformItems = [];
    this.selectedIndex = null;
    this.cropIndex = null;
    this.selectedObject = null;
    this.pushHistory(true);
  }

  swapImages(a: number, b: number) {
    if (a === b || a < 0 || b < 0 || a >= this.collageImages.length || b >= this.collageImages.length) return;
    const images = [...this.collageImages];
    const rotations = [...this.collageRotations];
    const transforms = this.collageTransforms.map((t) => ({ ...t }));
    const freeform = this.freeformItems.map((item) => ({ ...item }));
    [images[a], images[b]] = [images[b], images[a]];
    [rotations[a], rotations[b]] = [rotations[b], rotations[a]];
    [transforms[a], transforms[b]] = [transforms[b], transforms[a]];
    if (freeform.length > Math.max(a, b)) [freeform[a], freeform[b]] = [freeform[b], freeform[a]];
    this.collageImages = images;
    this.collageRotations = rotations;
    this.collageTransforms = transforms;
    this.freeformItems = freeform;
    this.pushHistory(true);
  }

  moveImage(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= this.collageImages.length) return;
    const target = Math.min(to, this.collageImages.length - 1);
    const images = [...this.collageImages];
    const rotations = [...this.collageRotations];
    const transforms = this.collageTransforms.map((t) => ({ ...t }));
    const freeform = this.freeformItems.map((item) => ({ ...item }));
    const [img] = images.splice(from, 1);
    const [rot] = rotations.splice(from, 1);
    const [tr] = transforms.splice(from, 1);
    images.splice(target, 0, img);
    rotations.splice(target, 0, rot);
    transforms.splice(target, 0, tr);
    if (freeform[from]) {
      const [ff] = freeform.splice(from, 1);
      freeform.splice(target, 0, ff);
    }
    this.collageImages = images;
    this.collageRotations = rotations;
    this.collageTransforms = transforms;
    this.freeformItems = freeform;
    this.selectedIndex = target;
    this.pushHistory(true);
  }

  shuffleImages() {
    if (this.collageImages.length < 2) return;
    const images = [...this.collageImages];
    const rotations = [...this.collageRotations];
    const transforms = this.collageTransforms.map((t) => ({ ...t }));
    for (let i = images.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [images[i], images[j]] = [images[j], images[i]];
      [rotations[i], rotations[j]] = [rotations[j], rotations[i]];
      [transforms[i], transforms[j]] = [transforms[j], transforms[i]];
    }
    this.collageImages = images;
    this.collageRotations = rotations;
    this.collageTransforms = transforms;
    this.pushHistory(true);
  }

  setRotation(index: number, angle: number) {
    if (index < 0 || index >= this.collageImages.length) return;
    const rot = [...this.collageRotations];
    rot[index] = angle;
    this.collageRotations = rot;
  }

  setTransform(index: number, patch: Partial<CellTransform>) {
    if (index < 0 || index >= this.collageImages.length) return;
    const transforms = this.collageTransforms.map((t) => ({ ...t }));
    transforms[index] = { ...transforms[index], ...patch };
    this.collageTransforms = transforms;
  }

  resetTransform(index: number) {
    this.setTransform(index, defaultTransform());
    this.pushHistory(true);
  }

  select(index: number | null) {
    this.selectedIndex = index;
    if (index !== null) this.selectedObject = null;
    if (this.cropIndex !== null && this.cropIndex !== index) this.cropIndex = null;
  }

  toggleCrop(index: number | null) {
    this.cropIndex = this.cropIndex === index ? null : index;
    if (index !== null) this.selectedIndex = index;
  }

  // ---------- Freeform board ----------
  private defaultFreeformItem(index: number): FreeformItem {
    const offset = (index % 7) * 0.045;
    const w = 0.48;
    const h = Math.min(0.72, w / this.currentAspect);
    return {
      x: Math.min(0.46, 0.12 + offset),
      y: Math.min(0.5, 0.12 + offset),
      w,
      h,
      z: index,
    };
  }

  /** Keep freeform rectangles aligned with the image list. Seeded from the grid on first use. */
  ensureFreeformItems() {
    const count = this.collageImages.length;
    if (count === 0) {
      if (this.freeformItems.length) this.freeformItems = [];
      return;
    }
    const hadItems = this.freeformItems.length > 0;
    const cells = hadItems ? [] : this.cells;
    const next = this.freeformItems.slice(0, count).map((item) => ({ ...item }));
    for (let i = next.length; i < count; i++) {
      const cell = cells[i];
      next.push(cell
        ? { x: cell.x, y: cell.y, w: cell.w, h: cell.h, z: i }
        : this.defaultFreeformItem(i));
    }
    this.freeformItems = next;
  }

  setLayoutMode(mode: 'structured' | 'freeform') {
    if (this.collage.layoutMode === mode) return;
    if (mode === 'freeform') this.ensureFreeformItems();
    this.collage = { ...this.collage, layoutMode: mode };
    this.selectedObject = null;
    this.cropIndex = null;
    this.pushHistory(true);
  }

  updateFreeformItem(index: number, patch: Partial<FreeformItem>, record = false) {
    const current = this.freeformItems[index];
    if (!current) return;
    const next = this.freeformItems.map((item) => ({ ...item }));
    next[index] = { ...next[index], ...patch };
    this.freeformItems = next;
    if (record) this.pushHistory(true);
  }

  resetFreeform() {
    const cells = this.cells;
    this.freeformItems = this.collageImages.map((_, index) => {
      const cell = cells[index];
      return cell
        ? { x: cell.x, y: cell.y, w: cell.w, h: cell.h, z: index }
        : this.defaultFreeformItem(index);
    });
    this.pushHistory(true);
  }

  bringFreeformForward(index: number) {
    const item = this.freeformItems[index];
    if (!item) return;
    const maxZ = Math.max(...this.freeformItems.map((entry) => entry.z));
    this.updateFreeformItem(index, { z: maxZ + 1 }, true);
  }

  sendFreeformBackward(index: number) {
    const item = this.freeformItems[index];
    if (!item) return;
    const minZ = Math.min(...this.freeformItems.map((entry) => entry.z));
    this.updateFreeformItem(index, { z: minZ - 1 }, true);
  }

  // ---------- Text & stickers ----------
  addText(text = 'Your text'): string {
    const id = uid();
    const offset = (this.textItems.length % 6) * 0.04;
    this.textItems = [...this.textItems, {
      id,
      text,
      x: 0.5,
      y: Math.min(0.7, 0.32 + offset),
      size: 72,
      font: 'inter',
      color: '#ffffff',
      strokeColor: '#111111',
      strokeWidth: 4,
      background: 'transparent',
      padding: 12,
      rotation: 0,
      opacity: 1,
      align: 'center',
      bold: true,
      italic: false,
      shadow: false,
    }];
    this.selectObject('text', id);
    this.pushHistory(true);
    return id;
  }

  updateText(id: string, patch: Partial<TextItem>, record = false) {
    const index = this.textItems.findIndex((item) => item.id === id);
    if (index < 0) return;
    const next = this.textItems.map((item) => ({ ...item }));
    next[index] = { ...next[index], ...patch };
    this.textItems = next;
    if (record) this.pushHistory(true);
  }

  removeText(id: string) {
    this.textItems = this.textItems.filter((item) => item.id !== id);
    if (this.selectedObject?.kind === 'text' && this.selectedObject.id === id) this.selectedObject = null;
    this.pushHistory(true);
  }

  duplicateText(id: string) {
    const source = this.textItems.find((item) => item.id === id);
    if (!source) return;
    const copy = { ...source, id: uid(), x: Math.min(0.95, source.x + 0.04), y: Math.min(0.95, source.y + 0.04) };
    this.textItems = [...this.textItems, copy];
    this.selectObject('text', copy.id);
    this.pushHistory(true);
  }

  addSticker(sticker: string): string {
    const id = uid();
    const offset = (this.stickerItems.length % 6) * 0.035;
    this.stickerItems = [...this.stickerItems, {
      id,
      sticker,
      x: 0.5 + offset,
      y: 0.5 + offset,
      size: 180,
      rotation: 0,
      opacity: 1,
    }];
    this.selectObject('sticker', id);
    this.pushHistory(true);
    return id;
  }

  updateSticker(id: string, patch: Partial<StickerItem>, record = false) {
    const index = this.stickerItems.findIndex((item) => item.id === id);
    if (index < 0) return;
    const next = this.stickerItems.map((item) => ({ ...item }));
    next[index] = { ...next[index], ...patch };
    this.stickerItems = next;
    if (record) this.pushHistory(true);
  }

  removeSticker(id: string) {
    this.stickerItems = this.stickerItems.filter((item) => item.id !== id);
    if (this.selectedObject?.kind === 'sticker' && this.selectedObject.id === id) this.selectedObject = null;
    this.pushHistory(true);
  }

  duplicateSticker(id: string) {
    const source = this.stickerItems.find((item) => item.id === id);
    if (!source) return;
    const copy = { ...source, id: uid(), x: Math.min(0.95, source.x + 0.04), y: Math.min(0.95, source.y + 0.04) };
    this.stickerItems = [...this.stickerItems, copy];
    this.selectObject('sticker', copy.id);
    this.pushHistory(true);
  }

  selectObject(kind: 'text' | 'sticker', id: string) {
    this.selectedObject = { kind, id };
    this.selectedIndex = null;
    this.cropIndex = null;
  }

  clearObjectSelection() {
    this.selectedObject = null;
  }

  bringElementForward(kind: 'text' | 'sticker', id: string) {
    if (kind === 'text') {
      const index = this.textItems.findIndex((item) => item.id === id);
      if (index < 0 || index === this.textItems.length - 1) return;
      const next = [...this.textItems];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      this.textItems = next;
    } else {
      const index = this.stickerItems.findIndex((item) => item.id === id);
      if (index < 0 || index === this.stickerItems.length - 1) return;
      const next = [...this.stickerItems];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      this.stickerItems = next;
    }
    this.pushHistory(true);
  }

  sendElementBackward(kind: 'text' | 'sticker', id: string) {
    if (kind === 'text') {
      const index = this.textItems.findIndex((item) => item.id === id);
      if (index <= 0) return;
      const next = [...this.textItems];
      [next[index], next[index - 1]] = [next[index - 1], next[index]];
      this.textItems = next;
    } else {
      const index = this.stickerItems.findIndex((item) => item.id === id);
      if (index <= 0) return;
      const next = [...this.stickerItems];
      [next[index], next[index - 1]] = [next[index - 1], next[index]];
      this.stickerItems = next;
    }
    this.pushHistory(true);
  }

  get selectedText(): TextItem | null {
    if (this.selectedObject?.kind !== 'text') return null;
    return this.textItems.find((item) => item.id === this.selectedObject!.id) ?? null;
  }

  get selectedSticker(): StickerItem | null {
    if (this.selectedObject?.kind !== 'sticker') return null;
    return this.stickerItems.find((item) => item.id === this.selectedObject!.id) ?? null;
  }

  // ---------- Collage settings ----------
  updateCollage<K extends keyof CollageSettings>(key: K, value: CollageSettings[K], record = true) {
    this.collage = { ...this.collage, [key]: value };
    if (record) this.pushHistory(true);
  }

  updateBackground<K extends keyof BackgroundSettings>(key: K, value: BackgroundSettings[K], record = true) {
    this.collage = {
      ...this.collage,
      background: { ...this.collage.background, [key]: value },
    };
    if (record) this.pushHistory(true);
  }

  setBackgroundImage(image: SelectedImage) {
    this.collage = {
      ...this.collage,
      background: { ...this.collage.background, image, type: 'image' },
    };
    this.pushHistory(true);
  }

  clearBackgroundImage() {
    this.collage = {
      ...this.collage,
      background: { ...this.collage.background, image: null, type: 'color' },
    };
    this.pushHistory(true);
  }

  applyStylePreset(id: string) {
    const preset = STYLE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    this.collage = {
      ...this.collage,
      borderWidth: preset.borderWidth,
      borderColor: preset.borderColor,
      borderRadius: preset.borderRadius,
      shadowIntensity: preset.shadowIntensity,
      gap: preset.gap,
    };
    this.pushHistory(true);
  }

  applyGridPreset(cols: number, rows: number) {
    this.collage = {
      ...this.collage,
      layoutMode: 'structured',
      columns: cols,
      rows,
      layout: null,
      activeFigure: null,
    };
    this.pushHistory(true);
  }

  applyLayoutPreset(preset: LayoutPreset) {
    this.collage = {
      ...this.collage,
      layoutMode: 'structured',
      columns: preset.cols,
      rows: preset.rows,
      layout: preset.cells.map((cell) => ({ ...cell })),
      activeFigure: null,
    };
    this.pushHistory(true);
  }

  applyFigure(kind: FigureKind, count: number, scale = this.collage.figureScale, record = true) {
    const n = clampFigureCount(kind, count);
    const cells = figureCells(kind, n, scale);
    this.collage = {
      ...this.collage,
      layoutMode: 'structured',
      columns: 1,
      rows: 1,
      layout: cells,
      activeFigure: kind,
      figurePhotoCount: cells.length,
      figureScale: scale,
    };
    if (record) this.pushHistory(true);
  }

  updateFigureCount(count: number, record = true) {
    if (!this.collage.activeFigure) return;
    if (this.collage.activeFigure === 'hexagon' || this.collage.activeFigure === 'honeycomb') return;
    this.applyFigure(this.collage.activeFigure, count, this.collage.figureScale, record);
  }

  updateFigureScale(scale: number, record = true) {
    if (!this.collage.activeFigure) return;
    this.applyFigure(this.collage.activeFigure, this.collage.figurePhotoCount, scale, record);
  }

  // ---------- Derived ----------
  get cells(): Cell[] { return cellsForCollage(this.collage); }
  get cellCount(): number { return this.collage.layoutMode === 'freeform' ? this.collageImages.length : this.cells.length; }
  get extraImageCount(): number { return this.collage.layoutMode === 'freeform' ? 0 : Math.max(0, this.collageImages.length - this.cellCount); }
  get animatedImages(): SelectedImage[] {
    this.gifVersion;
    return this.collageImages.filter((image) => image.isGif && this.gifSources.has(image.id));
  }
  get animatedGifCount(): number {
    this.gifVersion;
    let count = 0;
    for (const image of this.collageImages) {
      if (image.isGif && this.gifSources.get(image.id)?.animated) count++;
    }
    return count;
  }
  get maxGifReached(): boolean { return this.animatedGifCount >= 4; }
  get selectedImage(): SelectedImage | null {
    return this.selectedIndex !== null ? this.collageImages[this.selectedIndex] ?? null : null;
  }
  get currentAspect(): number {
    const map: Record<AspectRatio, number> = { '1:1': 1, '4:5': 4 / 5, '16:9': 16 / 9, '9:16': 9 / 16 };
    return map[this.collage.aspectRatio] ?? 1;
  }
  get outputHeight(): number { return Math.round(this.collage.outputWidth / this.currentAspect); }
  get maxGifDurationMs(): number {
    this.gifVersion;
    let max = 0;
    for (const image of this.collageImages) {
      const source = this.gifSources.get(image.id);
      if (source?.animated) max = Math.max(max, source.totalDuration);
    }
    return max;
  }

  // ---------- GIF ----------
  async syncGifs() {
    const seq = ++this.gifSyncSeq;
    this.gifError = '';
    const gifs = this.collageImages.filter((image) => image.isGif);
    const keep = new Set(gifs.slice(0, 4).map((image) => image.id));

    for (const [id, source] of this.gifSources) {
      if (!keep.has(id)) {
        source.close();
        this.gifSources.delete(id);
      }
    }

    for (const image of gifs.slice(0, 4)) {
      if (this.gifSources.has(image.id)) continue;
      try {
        const source = await GifSource.create(image.file);
        if (seq !== this.gifSyncSeq) {
          source?.close();
          return;
        }
        if (!this.collageImages.some((item) => item.id === image.id)) {
          source?.close();
          continue;
        }
        if (source) this.gifSources.set(image.id, source);
        else this.gifError = 'unsupported';
      } catch {
        this.gifError = 'decode';
      }
    }

    if (gifs.length > 4) this.gifError = 'limit';
    this.gifVersion++;
  }

  setGifOption<K extends keyof GifOptions>(key: K, value: GifOptions[K], record = false) {
    this.gifOptions = { ...this.gifOptions, [key]: value };
    if (record) this.pushHistory(true);
  }

  // ---------- Project ----------
  markSaved(savedAt = new Date()) {
    this.dirty = false;
    this.lastSavedAt = savedAt;
  }

  resetProject(name = 'Untitled collage') {
    this.closeGifs();
    this.collageImages = [];
    this.collageRotations = [];
    this.collageTransforms = [];
    this.selectedIndex = null;
    this.cropIndex = null;
    this.freeformItems = [];
    this.textItems = [];
    this.stickerItems = [];
    this.selectedObject = null;
    this.collage = defaultCollage();
    this.projectName = name;
    this.projectPath = '';
    this.history = [];
    this.historyIndex = -1;
    this.pushHistory(false);
    this.dirty = false;
    this.lastSavedAt = null;
  }

  closeGifs() {
    this.gifSources.forEach((source) => source.close());
    this.gifSources.clear();
    this.gifVersion++;
  }

  // ---------- Toasts / confirm ----------
  toast(message: string, type: ToastType = 'info', actionLabel?: string, action?: () => void) {
    const id = ++this.toastSeq;
    this.toasts = [...this.toasts, { id, message, type, actionLabel, action }];
    setTimeout(() => this.dismissToast(id), action ? 7000 : 4200);
  }

  dismissToast(id: number) {
    this.toasts = this.toasts.filter((toast) => toast.id !== id);
  }

  confirm(options: NonNullable<AppState['confirmState']>) {
    this.confirmState = options;
  }

  closeConfirm() { this.confirmState = null; }

  async runConfirm() {
    const confirm = this.confirmState;
    if (!confirm) return;
    this.confirmState = null;
    await confirm.onConfirm();
  }

  makeImage(file: File, path = '', name = file.name): SelectedImage {
    return {
      id: uid(),
      file,
      path,
      name,
      thumbUrl: URL.createObjectURL(file),
      isGif: /gif/i.test(file.type) || /\.gif$/i.test(file.name),
    };
  }
}

const KEY = Symbol('app-state');
export function setAppState() { return setContext(KEY, new AppState()); }
export function getAppState() { return getContext<AppState>(KEY); }
