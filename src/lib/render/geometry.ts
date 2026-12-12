import type { Cell, CellShape, CollageSettings } from './types.js';

export interface CellRect {
  x: number;
  y: number;
  w: number;
  h: number;
  shape: CellShape;
}

/**
 * Converts normalized layout cells to output pixels.
 *
 * `gap` and `padding` are stored in "design units" based on a 1024px canvas,
 * so a 12px gap looks the same at 1024, 2048 and 4096. Gaps are centered on
 * cell boundaries, which keeps the collage symmetrical (the old renderer had
 * gap on the left/top and 2×gap on the right/bottom).
 *
 * Figures are rendered inside a centered square so circles stay circles on
 * 16:9 and 9:16 canvases.
 */
export function computeCellRects(cells: Cell[], settings: CollageSettings, W: number, H: number): CellRect[] {
  const scale = W / 1024;
  const gap = settings.gap * scale;
  const padding = settings.padding * scale;
  let areaX = padding;
  let areaY = padding;
  let areaW = Math.max(1, W - padding * 2);
  let areaH = Math.max(1, H - padding * 2);

  if (settings.activeFigure) {
    const side = Math.max(1, Math.min(areaW, areaH));
    areaX += (areaW - side) / 2;
    areaY += (areaH - side) / 2;
    areaW = side;
    areaH = side;
  }

  return cells.map((cell) => {
    const x = areaX + cell.x * areaW + gap / 2;
    const y = areaY + cell.y * areaH + gap / 2;
    const w = Math.max(1, cell.w * areaW - gap);
    const h = Math.max(1, cell.h * areaH - gap);
    return { x, y, w, h, shape: cell.shape ?? 'rect' };
  });
}

export function shapePoints(shape: CellShape, x: number, y: number, w: number, h: number): number[] {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pts: number[] = [];
  if (shape === 'diamond') {
    pts.push(cx, cy - h / 2, cx + w / 2, cy, cx, cy + h / 2, cx - w / 2, cy);
  } else if (shape === 'star') {
    const rOuter = Math.min(w, h) / 2;
    const rInner = rOuter * 0.38;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
  } else if (shape === 'hexagon') {
    const rx = w / 2;
    const ry = h / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      pts.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
    }
  }
  return pts;
}

export function pointInPolygon(px: number, py: number, points: number[]): boolean {
  let inside = false;
  const n = points.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = points[i * 2];
    const yi = points[i * 2 + 1];
    const xj = points[j * 2];
    const yj = points[j * 2 + 1];
    const intersect = (yi > py) !== (yj > py)
      && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function hitTestCell(rects: CellRect[], x: number, y: number): number | null {
  for (let i = rects.length - 1; i >= 0; i--) {
    const c = rects[i];
    if (c.shape === 'rect') {
      if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return i;
    } else if (c.shape === 'hexagon' || c.shape === 'diamond' || c.shape === 'star') {
      const points = shapePoints(c.shape, c.x, c.y, c.w, c.h);
      if (points.length > 0 && pointInPolygon(x, y, points)) return i;
    } else {
      const nx = (x - (c.x + c.w / 2)) / (c.w / 2);
      const ny = (y - (c.y + c.h / 2)) / (c.h / 2);
      if (nx * nx + ny * ny <= 1) return i;
    }
  }
  return null;
}
