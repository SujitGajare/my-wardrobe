import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const folder = new Directory(Paths.document, 'photos');
const ready = () => {
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  return folder;
};

export const photoUri = (name: string) => new File(folder, name).uri;

/** Saves an upright copy, at most `max` pixels on the long side, and drops the camera's temporary file. */
export async function importPhoto(uri: string, name: string, max = 1280) {
  ready();
  const image = await ImageManipulator.manipulate(uri).renderAsync();
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const small = scale < 1 ? await ImageManipulator.manipulate(image).resize({ width: Math.round(image.width * scale) }).renderAsync() : image;
  const saved = await small.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  await new File(saved.uri).move(new File(folder, name), { overwrite: true });
  if (uri.startsWith(Paths.cache.uri)) {
    const temp = new File(uri);
    if (temp.exists) temp.delete();
  }
}

export function deletePhoto(name: string | null) {
  if (!name) return;
  const file = new File(folder, name);
  if (file.exists) file.delete();
}

export function deleteAllPhotos() {
  if (folder.exists) folder.delete();
}

export async function readPhoto(name: string): Promise<Uint8Array | null> {
  const file = new File(folder, name);
  return file.exists ? file.bytes() : null;
}

export async function writePhoto(name: string, bytes: Uint8Array) {
  ready();
  const file = new File(folder, name);
  if (!file.exists) file.create();
  await file.write(bytes);
}
