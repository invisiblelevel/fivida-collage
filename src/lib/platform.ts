/**
 * Small platform shim: the same UI runs in Tauri and in a normal browser
 * (useful for development and screenshots). Tauri modules are loaded lazily so
 * the web build never crashes on `window.__TAURI_INTERNALS__` being absent.
 */

export const isTauri = (): boolean =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'bmp', 'heic', 'heif'];
const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  bmp: 'image/bmp',
  heic: 'image/heic',
  heif: 'image/heif',
  json: 'application/json',
  fivida: 'application/json',
};

export function extensionOf(name: string): string {
  const match = /\.([a-z0-9]+)$/i.exec(name);
  return match ? match[1].toLowerCase() : '';
}

export function mimeFor(name: string): string {
  return MIME[extensionOf(name)] ?? 'application/octet-stream';
}

function fileNameFromPath(path: string): string {
  return path.split(/[\\/]/).pop() || 'image';
}

function pickViaInput(accept: string, multiple: boolean): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    document.body.appendChild(input);
    let settled = false;
    const finish = (files: File[]) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(files);
    };
    input.addEventListener('change', () => finish(Array.from(input.files ?? [])));
    input.addEventListener('cancel', () => finish([]));
    input.click();
  });
}

export interface PickedFile {
  file: File;
  path: string;
}

export async function pickImageFiles(kind: 'image' | 'gif' = 'image', multiple = true): Promise<PickedFile[]> {
  const extensions = kind === 'gif' ? ['gif'] : IMAGE_EXTENSIONS;
  const accept = kind === 'gif' ? 'image/gif,.gif' : IMAGE_EXTENSIONS.map((ext) => `.${ext}`).join(',');
  if (!isTauri()) {
    const files = await pickViaInput(accept, multiple);
    return files.map((file) => ({ file, path: '' }));
  }
  const { open } = await import('@tauri-apps/plugin-dialog');
  const { readFile } = await import('@tauri-apps/plugin-fs');
  const selected = await open({
    multiple,
    pickerMode: 'image',
    filters: [{ name: kind === 'gif' ? 'GIF' : 'Images', extensions }],
  });
  if (!selected) return [];
  const paths = Array.isArray(selected) ? selected : [selected];
  const out: PickedFile[] = [];
  for (const path of paths) {
    const name = fileNameFromPath(path);
    const data = await readFile(path);
    out.push({ file: new File([data], name, { type: mimeFor(name) }), path });
  }
  return out;
}

export async function readPathAsFile(path: string): Promise<File | null> {
  try {
    const { readFile } = await import('@tauri-apps/plugin-fs');
    const data = await readFile(path);
    const name = fileNameFromPath(path);
    return new File([data], name, { type: mimeFor(name) });
  } catch {
    return null;
  }
}

export interface SaveResult {
  path: string;
  name: string;
}

export async function saveBytes(
  bytes: Uint8Array,
  defaultName: string,
  filters: { name: string; extensions: string[] }[],
): Promise<SaveResult | null> {
  if (!isTauri()) {
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeFor(defaultName) });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = defaultName;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { path: '', name: defaultName };
  }
  const { save } = await import('@tauri-apps/plugin-dialog');
  const { writeFile } = await import('@tauri-apps/plugin-fs');
  const path = await save({ defaultPath: defaultName, filters });
  if (!path) return null;
  await writeFile(path, bytes);
  return { path, name: fileNameFromPath(path) };
}

export function bytesToText(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

export function textToBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

export async function pickProjectFile(): Promise<{ text: string; path: string } | null> {
  if (!isTauri()) {
    const files = await pickViaInput('.fivida,.json,application/json', false);
    if (!files[0]) return null;
    return { text: await files[0].text(), path: '' };
  }
  const { open } = await import('@tauri-apps/plugin-dialog');
  const { readFile } = await import('@tauri-apps/plugin-fs');
  const selected = await open({
    multiple: false,
    filters: [{ name: 'Fivida project', extensions: ['fivida', 'json'] }],
  });
  if (!selected) return null;
  const path = Array.isArray(selected) ? selected[0] : selected;
  const data = await readFile(path);
  return { text: bytesToText(data), path };
}

export async function openPath(path: string) {
  if (!path || !isTauri()) return;
  try {
    const { revealItemInDir } = await import('@tauri-apps/plugin-opener');
    await revealItemInDir(path);
  } catch {
    // Best effort: the path is still shown in the toast.
  }
}

export async function openExternal(url: string) {
  if (isTauri()) {
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
      return;
    } catch {
      // fall through to window.open
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function copyBlob(blob: Blob): Promise<boolean> {
  try {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) return false;
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    return true;
  } catch {
    return false;
  }
}

export async function listenFileDrop(
  onFiles: (paths: string[]) => void,
  onOver: (over: boolean) => void,
): Promise<() => void> {
  if (!isTauri()) return () => {};
  try {
    const { getCurrentWebview } = await import('@tauri-apps/api/webview');
    return await getCurrentWebview().onDragDropEvent((event) => {
      if (event.payload.type === 'over') onOver(true);
      else if (event.payload.type === 'leave') onOver(false);
      else if (event.payload.type === 'drop') {
        onOver(false);
        onFiles(event.payload.paths ?? []);
      }
    });
  } catch {
    return () => {};
  }
}

export async function listenWindowClose(handler: () => boolean): Promise<() => void> {
  if (!isTauri()) return () => {};
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    return await getCurrentWindow().onCloseRequested(async (event) => {
      if (handler()) event.preventDefault();
    });
  } catch {
    return () => {};
  }
}

export async function destroyWindow() {
  if (!isTauri()) {
    window.close();
    return;
  }
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().destroy();
  } catch {
    // ignore
  }
}

export function dateStamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}

export function safeFileName(name: string, fallback = 'fivida-collage'): string {
  const clean = name.trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').slice(0, 64);
  return clean || fallback;
}
