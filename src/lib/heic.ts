import { detectImageType } from './platform.js';

export function isHeicFile(file: Pick<File, 'name' | 'type'>): boolean {
  return /\.(heic|heif)$/i.test(file.name) || /^image\/hei[cf]$/i.test(file.type);
}

/** Convert iPhone HEIC/HEIF to JPEG locally, before the normal image pipeline sees it. */
export async function convertHeicIfNeeded(file: File): Promise<File> {
  let heic = isHeicFile(file);
  if (!heic) {
    try {
      const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
      const type = detectImageType(head);
      heic = type?.ext === 'heic' || type?.ext === 'heif';
    } catch { /* not sniffable */ }
  }
  if (!heic) return file;
  const { default: heic2any } = await import('heic2any');
  const result = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
  const blob = Array.isArray(result) ? result[0] : result;
  if (!blob) throw new Error('HEIC conversion returned no image');
  const name = file.name.replace(/\.(heic|heif)$/i, '.jpg');
  return new File([blob], name, { type: 'image/jpeg' });
}
