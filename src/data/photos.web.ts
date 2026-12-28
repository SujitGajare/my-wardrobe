// The browser version keeps photos in memory: it is only for checking screens during development.
const files = new Map<string, string>();
export const photoUri = (name: string) => files.get(name) ?? '';

export async function importPhoto(uri: string, name: string, max = 1280) {
  const img = await createImageBitmap(await (await fetch(uri)).blob());
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  files.set(name, canvas.toDataURL('image/jpeg', 0.85));
}
export const setPhoto = (name: string, uri: string) => void files.set(name, uri);
export const deletePhoto = (name: string | null) => void (name && files.delete(name));
export const deleteAllPhotos = () => files.clear();
export const readPhoto = async (name: string) => (files.has(name) ? new Uint8Array(await (await fetch(files.get(name)!)).arrayBuffer()) : null);
export async function writePhoto(name: string, bytes: Uint8Array) {
  files.set(name, URL.createObjectURL(new Blob([bytes as BlobPart])));
}
