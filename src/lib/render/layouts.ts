import type { Cell, FigureKind } from './types.js';

export interface GridPreset {
  cols: number;
  rows: number;
  label: string;
}

export const GRID_PRESETS: GridPreset[] = [
  { cols: 1, rows: 2, label: '1×2' },
  { cols: 2, rows: 1, label: '2×1' },
  { cols: 1, rows: 3, label: '1×3' },
  { cols: 3, rows: 1, label: '3×1' },
  { cols: 1, rows: 4, label: '1×4' },
  { cols: 4, rows: 1, label: '4×1' },
  { cols: 2, rows: 2, label: '2×2' },
  { cols: 2, rows: 3, label: '2×3' },
  { cols: 3, rows: 2, label: '3×2' },
  { cols: 3, rows: 3, label: '3×3' },
  { cols: 3, rows: 4, label: '3×4' },
  { cols: 4, rows: 3, label: '4×3' },
  { cols: 4, rows: 4, label: '4×4' },
  { cols: 5, rows: 3, label: '5×3' },
  { cols: 3, rows: 5, label: '3×5' },
];

export interface LayoutPreset {
  id: string;
  nameKey: string;
  cols: number;
  rows: number;
  cells: Cell[];
}

const c = (x: number, y: number, w: number, h: number): Cell => ({ x, y, w, h });

export const LAYOUT_PRESETS: LayoutPreset[] = [
  // 3 photos
  {
    id: 'journal-3', nameKey: 'layouts.journal', cols: 2, rows: 2,
    cells: [c(0, 0, 2 / 3, 1), c(2 / 3, 0, 1 / 3, 1 / 2), c(2 / 3, 1 / 2, 1 / 3, 1 / 2)],
  },
  {
    id: 'header-3', nameKey: 'layouts.header', cols: 2, rows: 2,
    cells: [c(0, 0, 1, 1 / 2), c(0, 1 / 2, 1 / 2, 1 / 2), c(1 / 2, 1 / 2, 1 / 2, 1 / 2)],
  },
  {
    id: 'header-down-3', nameKey: 'layouts.headerDown', cols: 2, rows: 2,
    cells: [c(0, 0, 1 / 2, 1 / 2), c(1 / 2, 0, 1 / 2, 1 / 2), c(0, 1 / 2, 1, 1 / 2)],
  },
  {
    id: 'triptych', nameKey: 'layouts.triptych', cols: 3, rows: 1,
    cells: [c(0, 0, 1 / 4, 1), c(1 / 4, 0, 1 / 2, 1), c(3 / 4, 0, 1 / 4, 1)],
  },

  // 4 photos
  {
    id: 'journal-4', nameKey: 'layouts.journal', cols: 2, rows: 3,
    cells: [c(0, 0, 1 / 2, 1), c(1 / 2, 0, 1 / 2, 1 / 3), c(1 / 2, 1 / 3, 1 / 2, 1 / 3), c(1 / 2, 2 / 3, 1 / 2, 1 / 3)],
  },
  {
    id: 'header-4', nameKey: 'layouts.header', cols: 3, rows: 2,
    cells: [c(0, 0, 1, 1 / 2), c(0, 1 / 2, 1 / 3, 1 / 2), c(1 / 3, 1 / 2, 1 / 3, 1 / 2), c(2 / 3, 1 / 2, 1 / 3, 1 / 2)],
  },
  {
    id: 'header-down-4', nameKey: 'layouts.headerDown', cols: 3, rows: 2,
    cells: [c(0, 0, 1 / 3, 1 / 2), c(1 / 3, 0, 1 / 3, 1 / 2), c(2 / 3, 0, 1 / 3, 1 / 2), c(0, 1 / 2, 1, 1 / 2)],
  },
  {
    id: 'big-top-4', nameKey: 'layouts.bigTop', cols: 3, rows: 2,
    cells: [c(0, 0, 1, 2 / 3), c(0, 2 / 3, 1 / 3, 1 / 3), c(1 / 3, 2 / 3, 1 / 3, 1 / 3), c(2 / 3, 2 / 3, 1 / 3, 1 / 3)],
  },
  {
    id: 'film-4', nameKey: 'layouts.film', cols: 2, rows: 3,
    cells: [c(0, 0, 1, 1 / 4), c(0, 1 / 4, 1 / 2, 1 / 2), c(1 / 2, 1 / 4, 1 / 2, 1 / 2), c(0, 3 / 4, 1, 1 / 4)],
  },

  // 5 photos
  {
    id: 'mosaic-5', nameKey: 'layouts.mosaic', cols: 3, rows: 2,
    cells: [c(0, 0, 2 / 3, 1 / 2), c(2 / 3, 0, 1 / 3, 1 / 2), c(0, 1 / 2, 1 / 3, 1 / 2), c(1 / 3, 1 / 2, 1 / 3, 1 / 2), c(2 / 3, 1 / 2, 1 / 3, 1 / 2)],
  },
  {
    id: 'mosaic-down-5', nameKey: 'layouts.mosaicDown', cols: 3, rows: 2,
    cells: [c(0, 0, 1 / 3, 1 / 2), c(1 / 3, 0, 1 / 3, 1 / 2), c(2 / 3, 0, 1 / 3, 1 / 2), c(0, 1 / 2, 2 / 3, 1 / 2), c(2 / 3, 1 / 2, 1 / 3, 1 / 2)],
  },
  {
    id: 'journal-5', nameKey: 'layouts.journal', cols: 2, rows: 4,
    cells: [c(0, 0, 2 / 3, 1), c(2 / 3, 0, 1 / 3, 1 / 4), c(2 / 3, 1 / 4, 1 / 3, 1 / 4), c(2 / 3, 1 / 2, 1 / 3, 1 / 4), c(2 / 3, 3 / 4, 1 / 3, 1 / 4)],
  },
  {
    // 5 cells: 1 / 2 / 2. The old preset was called pyramid-5 but had 6 cells.
    id: 'pyramid-5', nameKey: 'layouts.pyramid', cols: 3, rows: 3,
    cells: [
      c(1 / 3, 0, 1 / 3, 1 / 3),
      c(0, 1 / 3, 1 / 3, 1 / 3), c(1 / 3, 1 / 3, 1 / 3, 1 / 3),
      c(1 / 6, 2 / 3, 1 / 3, 1 / 3), c(1 / 2, 2 / 3, 1 / 3, 1 / 3),
    ],
  },
  {
    id: 'polaroid-5', nameKey: 'layouts.polaroid', cols: 3, rows: 3,
    cells: [c(0, 0, 1 / 3, 1 / 3), c(2 / 3, 0, 1 / 3, 1 / 3), c(1 / 3, 1 / 3, 1 / 3, 1 / 3), c(0, 2 / 3, 1 / 3, 1 / 3), c(2 / 3, 2 / 3, 1 / 3, 1 / 3)],
  },

  // 6 photos
  {
    id: 'journal-6', nameKey: 'layouts.journal', cols: 2, rows: 5,
    cells: [c(0, 0, 1 / 2, 1), c(1 / 2, 0, 1 / 2, 1 / 5), c(1 / 2, 1 / 5, 1 / 2, 1 / 5), c(1 / 2, 2 / 5, 1 / 2, 1 / 5), c(1 / 2, 3 / 5, 1 / 2, 1 / 5), c(1 / 2, 4 / 5, 1 / 2, 1 / 5)],
  },
  {
    id: 'header-6', nameKey: 'layouts.header', cols: 3, rows: 3,
    cells: [c(0, 0, 1, 1 / 3), c(0, 1 / 3, 1 / 3, 1 / 3), c(1 / 3, 1 / 3, 1 / 3, 1 / 3), c(2 / 3, 1 / 3, 1 / 3, 1 / 3), c(0, 2 / 3, 1 / 2, 1 / 3), c(1 / 2, 2 / 3, 1 / 2, 1 / 3)],
  },
  {
    id: 'film-6', nameKey: 'layouts.film', cols: 2, rows: 4,
    cells: [c(0, 0, 1, 1 / 6), c(0, 1 / 6, 1 / 2, 1 / 3), c(1 / 2, 1 / 6, 1 / 2, 1 / 3), c(0, 1 / 2, 1 / 2, 1 / 3), c(1 / 2, 1 / 2, 1 / 2, 1 / 3), c(0, 5 / 6, 1, 1 / 6)],
  },

  // 7 photos
  {
    id: 'mosaic-7', nameKey: 'layouts.mosaic', cols: 3, rows: 3,
    cells: [c(0, 0, 1, 1 / 2), c(0, 1 / 2, 1 / 3, 1 / 4), c(1 / 3, 1 / 2, 1 / 3, 1 / 4), c(2 / 3, 1 / 2, 1 / 3, 1 / 4), c(0, 3 / 4, 1 / 3, 1 / 4), c(1 / 3, 3 / 4, 1 / 3, 1 / 4), c(2 / 3, 3 / 4, 1 / 3, 1 / 4)],
  },

  // 8 photos
  {
    id: 'mosaic-8', nameKey: 'layouts.mosaic', cols: 3, rows: 3,
    cells: [c(0, 0, 1 / 2, 1 / 2), c(1 / 2, 0, 1 / 2, 1 / 2), c(0, 1 / 2, 1 / 3, 1 / 4), c(1 / 3, 1 / 2, 1 / 3, 1 / 4), c(2 / 3, 1 / 2, 1 / 3, 1 / 4), c(0, 3 / 4, 1 / 3, 1 / 4), c(1 / 3, 3 / 4, 1 / 3, 1 / 4), c(2 / 3, 3 / 4, 1 / 3, 1 / 4)],
  },
];

export function buildGridCells(cols: number, rows: number): Cell[] {
  const cells: Cell[] = [];
  const cw = 1 / Math.max(1, cols);
  const ch = 1 / Math.max(1, rows);
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      cells.push({ x: col * cw, y: r * ch, w: cw, h: ch });
    }
  }
  return cells;
}

export function layoutCount(preset: LayoutPreset): number {
  return preset.cells.length;
}

export function cellsForCollage(collage: { layout: Cell[] | null; columns: number; rows: number }): Cell[] {
  if (collage.layout && collage.layout.length > 0) return collage.layout;
  return buildGridCells(collage.columns, collage.rows);
}

export function defaultFigureCount(kind: FigureKind): number {
  if (kind === 'hexagon') return 7;
  if (kind === 'honeycomb') return 19;
  return 6;
}

export function clampFigureCount(kind: FigureKind, n: number): number {
  if (kind === 'hexagon') return 7;
  if (kind === 'honeycomb') return 19;
  return Math.max(4, Math.min(16, Math.round(n)));
}

export function figureCells(kind: FigureKind, count: number, scale = 1): Cell[] {
  switch (kind) {
    case 'circle': return circleCells(clampFigureCount(kind, count), scale);
    case 'ellipse': return ellipseCells(clampFigureCount(kind, count), scale);
    case 'pyramid': return pyramidCells(clampFigureCount(kind, count), scale);
    case 'hexagon': return hexagonCells(scale);
    case 'honeycomb': return honeycombCells(scale);
    case 'diamonds': return diamondCells(clampFigureCount(kind, count), scale);
    case 'stars': return starCells(clampFigureCount(kind, count), scale);
  }
}

function circleCells(n: number, scale: number): Cell[] {
  const R = 0.36;
  const baseD = Math.min(0.30, ((2 * Math.PI * R) / n) * 0.92);
  const d = baseD * scale;
  const cells: Cell[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    const cx = 0.5 + R * Math.cos(angle);
    const cy = 0.5 + R * Math.sin(angle);
    cells.push({ x: cx - d / 2, y: cy - d / 2, w: d, h: d, shape: 'circle' });
  }
  return cells;
}

function ellipseCells(n: number, scale: number): Cell[] {
  const a = 0.40;
  const b = 0.28;
  const h = ((a - b) * (a - b)) / ((a + b) * (a + b));
  const perimeter = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  const baseCell = Math.min(0.26, (perimeter / n) * 0.9);
  const d = baseCell * scale;
  const cells: Cell[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    const cx = 0.5 + a * Math.cos(angle);
    const cy = 0.5 + b * Math.sin(angle);
    cells.push({ x: cx - d / 2, y: cy - d / 2, w: d, h: d, shape: 'ellipse' });
  }
  return cells;
}

/**
 * Rows grow from 1 to the widest row. The last row absorbs the remainder,
 * so any count 4..16 produces a sensible pyramid instead of a tail cell.
 */
function pyramidCells(n: number, scale: number): Cell[] {
  let rowsCount = Math.max(2, Math.ceil((Math.sqrt(8 * n + 1) - 1) / 2) - 1);
  while (rowsCount > 2 && (rowsCount * (rowsCount - 1)) / 2 >= n) rowsCount--;
  const rows: number[] = [];
  for (let i = 0; i < rowsCount - 1; i++) rows.push(i + 1);
  const used = (rowsCount * (rowsCount - 1)) / 2;
  rows.push(Math.max(rowsCount - 1, n - used));

  const maxWidth = Math.max(...rows);
  const d = (1 / maxWidth) * 0.92 * scale;
  const totalH = rows.length * d;
  const startY = 0.5 - totalH / 2;
  const cells: Cell[] = [];
  rows.forEach((count, row) => {
    const rowW = count * d;
    const startX = 0.5 - rowW / 2;
    for (let i = 0; i < count; i++) {
      cells.push({ x: startX + i * d, y: startY + row * d, w: d, h: d, shape: 'circle' });
    }
  });
  return cells;
}

function hexagonCells(scale: number): Cell[] {
  const R = 0.30;
  const d = 0.28 * scale;
  const cells: Cell[] = [{ x: 0.5 - d / 2, y: 0.5 - d / 2, w: d, h: d, shape: 'hexagon' }];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
    cells.push({
      x: 0.5 + R * Math.cos(angle) - d / 2,
      y: 0.5 + R * Math.sin(angle) - d / 2,
      w: d, h: d, shape: 'hexagon',
    });
  }
  return cells;
}

function honeycombCells(scale: number): Cell[] {
  const d = 0.22 * scale;
  const stepX = d * 0.87;
  const stepY = d * 0.75;
  const rowCounts = [3, 4, 5, 4, 3];
  const cells: Cell[] = [];
  rowCounts.forEach((rowCount, row) => {
    const rowW = rowCount * stepX;
    const startX = 0.5 - rowW / 2 + stepX / 2;
    for (let col = 0; col < rowCount; col++) {
      const cx = startX + col * stepX;
      const cy = 0.5 + (row - (rowCounts.length - 1) / 2) * stepY;
      cells.push({ x: cx - d / 2, y: cy - d / 2, w: d, h: d, shape: 'hexagon' });
    }
  });
  return cells;
}

function diamondCells(n: number, scale: number): Cell[] {
  return squareGridCells(n, scale, 'diamond');
}

function starCells(n: number, scale: number): Cell[] {
  return squareGridCells(n, scale, 'star');
}

/** n cells in a centered, near-square grid (4, 5, 6 ... all work). */
function squareGridCells(n: number, scale: number, shape: 'diamond' | 'star'): Cell[] {
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const step = 1 / Math.max(cols, rows);
  const d = step * 1.02 * scale;
  const totalH = rows * step;
  const startY = 0.5 - totalH / 2;
  const cells: Cell[] = [];
  for (let row = 0; row < rows; row++) {
    const count = Math.min(cols, n - row * cols);
    const startX = 0.5 - (count * step) / 2;
    for (let col = 0; col < count; col++) {
      const cx = startX + col * step + step / 2;
      const cy = startY + row * step + step / 2;
      cells.push({ x: cx - d / 2, y: cy - d / 2, w: d, h: d, shape });
    }
  }
  return cells;
}
