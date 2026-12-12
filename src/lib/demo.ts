export interface DemoFile {
  file: File;
  path: string;
}

const PHOTOS = ['photo1.jpg', 'photo2.jpg', 'photo3.jpg', 'photo4.jpg', 'photo5.jpg', 'photo6.jpg'];
const GIFS = ['anim1.gif', 'anim2.gif', 'anim3.gif', 'anim4.gif'];

async function fetchAsFile(name: string): Promise<File> {
  const response = await fetch(`/demo/${name}`);
  if (!response.ok) throw new Error(`Missing demo asset: ${name}`);
  const blob = await response.blob();
  return new File([blob], name, { type: blob.type || (name.endsWith('.gif') ? 'image/gif' : 'image/jpeg') });
}

export async function loadPhotoDemo(): Promise<DemoFile[]> {
  const files = await Promise.all(PHOTOS.map(fetchAsFile));
  return files.map((file) => ({ file, path: '' }));
}

export async function loadGifDemo(): Promise<DemoFile[]> {
  const gifs = await Promise.all(GIFS.map(fetchAsFile));
  const photos = await Promise.all(PHOTOS.slice(0, 2).map(fetchAsFile));
  return [...gifs, ...photos].map((file) => ({ file, path: '' }));
}
