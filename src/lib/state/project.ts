import type { AppState } from '$lib/state/appState.svelte.js';
import type {
  CellTransform,
  CollageSettings,
  FreeformItem,
  GifOptions,
  StickerItem,
  TextItem,
} from '$lib/render/types.js';
import { defaultBackground, defaultCollage } from '$lib/render/defaults.js';
import { isTauri, readPathAsFile, saveBytes, textToBytes, pickProjectFile, dateStamp, safeFileName } from '$lib/platform.js';
import { t } from '$lib/i18n/index.js';
import { convertHeicIfNeeded } from '$lib/heic.js';

export const PROJECT_VERSION = 3;
const AUTOSAVE_KEY = 'fivida.autosave.v2';

export interface ProjectImageRef {
  path: string;
  name: string;
}

export interface ProjectFile {
  app: 'fivida-collage';
  version: number;
  name: string;
  collage: CollageSettings;
  backgroundImage: ProjectImageRef | null;
  images: ProjectImageRef[];
  rotations: number[];
  transforms: CellTransform[];
  freeform: FreeformItem[];
  texts: TextItem[];
  stickers: StickerItem[];
  gifOptions: GifOptions;
  savedAt: string;
}

function refsFrom(app: AppState): ProjectImageRef[] {
  return app.collageImages.map((image) => ({ path: image.path, name: image.name }));
}

export function projectFromState(app: AppState): ProjectFile {
  const collage: CollageSettings = {
    ...app.collage,
    layout: app.collage.layout ? app.collage.layout.map((cell) => ({ ...cell })) : null,
    background: { ...app.collage.background, image: null },
  };
  return {
    app: 'fivida-collage',
    version: PROJECT_VERSION,
    name: app.projectName || 'Untitled collage',
    collage,
    backgroundImage: app.collage.background.image
      ? { path: app.collage.background.image.path, name: app.collage.background.image.name }
      : null,
    images: refsFrom(app),
    rotations: [...app.collageRotations],
    transforms: app.collageTransforms.map((transform) => ({ ...transform })),
    freeform: app.freeformItems.map((item) => ({ ...item })),
    texts: app.textItems.map((item) => ({ ...item })),
    stickers: app.stickerItems.map((item) => ({ ...item })),
    gifOptions: { ...app.gifOptions },
    savedAt: new Date().toISOString(),
  };
}

function mergeCollage(raw: Partial<CollageSettings> | null | undefined): CollageSettings {
  const base = defaultCollage();
  if (!raw) return base;
  const background = { ...defaultBackground(), ...(raw.background ?? {}) };
  background.image = null;
  return {
    ...base,
    ...raw,
    background,
    layout: raw.layout ? raw.layout.map((cell) => ({ ...cell })) : null,
    layoutMode: raw.layoutMode === 'freeform' ? 'freeform' : 'structured',
  };
}

export function projectToJson(project: ProjectFile): string {
  return JSON.stringify(project, null, 2);
}

export function parseProject(text: string): ProjectFile | null {
  try {
    const data = JSON.parse(text) as ProjectFile;
    if (!data || data.app !== 'fivida-collage' || !data.collage) return null;
    return {
      ...data,
      version: data.version ?? 1,
      images: Array.isArray(data.images) ? data.images : [],
      rotations: Array.isArray(data.rotations) ? data.rotations : [],
      transforms: Array.isArray(data.transforms) ? data.transforms : [],
      freeform: Array.isArray(data.freeform) ? data.freeform : [],
      texts: Array.isArray(data.texts) ? data.texts : [],
      stickers: Array.isArray(data.stickers) ? data.stickers : [],
      gifOptions: data.gifOptions ?? { width: 768, fps: 12, durationMs: 4000 },
      name: data.name || 'Untitled collage',
    };
  } catch {
    return null;
  }
}

async function fileForRef(ref: ProjectImageRef): Promise<File | null> {
  if (!ref.path) return null;
  return readPathAsFile(ref.path);
}

/** Loads images from disk and applies the project to the state. */
export async function applyProject(app: AppState, project: ProjectFile): Promise<{ loaded: number; missing: number }> {
  const images = [];
  let missing = 0;
  for (const ref of project.images) {
    const file = await fileForRef(ref);
    if (!file) {
      missing++;
      continue;
    }
    images.push(app.makeImage(await convertHeicIfNeeded(file), ref.path, ref.name || file.name));
  }

  let background = null;
  if (project.backgroundImage?.path) {
    const file = await fileForRef(project.backgroundImage);
    if (file) background = app.makeImage(await convertHeicIfNeeded(file), project.backgroundImage.path, project.backgroundImage.name || file.name);
    else missing++;
  }

  app.closeGifs();
  app.collageImages = images;
  app.collageRotations = images.map((_, index) => Number(project.rotations[index] ?? 0));
  app.collageTransforms = images.map((_, index) => ({
    zoom: Number(project.transforms[index]?.zoom ?? 1),
    offsetX: Number(project.transforms[index]?.offsetX ?? 0),
    offsetY: Number(project.transforms[index]?.offsetY ?? 0),
  }));
  app.freeformItems = images.flatMap((_, index) => {
    const item = project.freeform?.[index];
    if (item) return [{ ...item }];
    return project.collage.layoutMode === 'freeform'
      ? [{ x: 0.12 + (index % 6) * 0.06, y: 0.15 + (index % 6) * 0.06, w: 0.48, h: 0.48, z: index }]
      : [];
  });
  app.textItems = (project.texts ?? []).map((item) => ({ ...item }));
  app.stickerItems = (project.stickers ?? []).map((item) => ({ ...item }));
  app.selectedIndex = images.length ? 0 : null;
  app.cropIndex = null;
  app.selectedObject = null;
  const collage = mergeCollage(project.collage);
  if (background) {
    collage.background.image = background;
    collage.background.type = 'image';
  }
  app.collage = collage;
  if (collage.layoutMode === 'freeform') app.ensureFreeformItems();
  app.gifOptions = {
    width: Number(project.gifOptions?.width ?? 768),
    fps: Number(project.gifOptions?.fps ?? 12),
    durationMs: Number(project.gifOptions?.durationMs ?? 4000),
  };
  app.projectName = project.name || 'Untitled collage';
  app.history = [];
  app.historyIndex = -1;
  app.pushHistory(false);
  app.dirty = false;
  app.lastSavedAt = new Date();
  await app.syncGifs();
  return { loaded: images.length, missing };
}

export async function openProject(app: AppState): Promise<boolean> {
  const picked = await pickProjectFile();
  if (!picked) return false;
  const project = parseProject(picked.text);
  if (!project) {
    app.toast(t(app.locale, 'project.invalid'), 'error');
    return false;
  }
  const result = await applyProject(app, project);
  app.projectPath = picked.path;
  app.markSaved();
  app.toast(
    t(app.locale, result.missing > 0 ? 'project.loadedPartial' : 'project.loaded'),
    result.missing > 0 ? 'info' : 'success',
  );
  return true;
}

export async function saveProject(app: AppState, forceDialog = false): Promise<boolean> {
  const project = projectFromState(app);
  const json = projectToJson(project);
  if (app.projectPath && !forceDialog && isTauri()) {
    try {
      const { writeFile } = await import('@tauri-apps/plugin-fs');
      await writeFile(app.projectPath, textToBytes(json));
      app.markSaved();
      app.toast(t(app.locale, 'project.saved'), 'success');
      return true;
    } catch {
      // Fall through to the Save As dialog.
    }
  }
  const name = `${safeFileName(app.projectName, 'fivida-project')}-${dateStamp()}.fivida`;
  const result = await saveBytes(textToBytes(json), name, [
    { name: 'Fivida project', extensions: ['fivida', 'json'] },
  ]);
  if (!result) return false;
  app.projectPath = result.path;
  app.markSaved();
  app.toast(t(app.locale, 'project.saved'), 'success');
  return true;
}

export function saveAutosave(app: AppState) {
  if (!isTauri()) return;
  try {
    const project = projectFromState(app);
    localStorage.setItem(AUTOSAVE_KEY, projectToJson(project));
    app.hasAutosave = true;
  } catch {
    // Quota or serialization error: autosave is best effort.
  }
}

export function hasAutosave(): boolean {
  if (!isTauri()) return false;
  try {
    return Boolean(localStorage.getItem(AUTOSAVE_KEY));
  } catch {
    return false;
  }
}

export async function restoreAutosave(app: AppState): Promise<boolean> {
  try {
    const text = localStorage.getItem(AUTOSAVE_KEY);
    if (!text) return false;
    const project = parseProject(text);
    if (!project) return false;
    const result = await applyProject(app, project);
    app.projectPath = '';
    app.markSaved();
    app.toast(t(app.locale, result.missing > 0 ? 'project.loadedPartial' : 'project.restored'), 'success');
    return true;
  } catch {
    return false;
  }
}

export function clearAutosave() {
  try { localStorage.removeItem(AUTOSAVE_KEY); } catch { /* ignore */ }
}
