import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { today } from './model';
import { readPhoto, writePhoto } from './photos';
import { getState, mergeBackup } from './store';
import { vision } from '../vision/native';
import { BackupError, packBackup, unpackBackup } from './zip';

const zip = 'application/zip';

/** One file with the profile, items, looks and photos. */
async function makeBackup() {
  const { profile, items, looks } = getState();
  const photos: Record<string, Uint8Array> = {};
  for (const name of [profile.photo, ...items.flatMap((i) => [i.photo, i.cutout])]) {
    const bytes = name && (await readPhoto(name));
    if (name && bytes) photos[name] = bytes;
  }
  const file = new File(Paths.cache, `My Wardrobe backup ${today()}.zip`);
  if (file.exists) file.delete();
  file.create();
  await file.write(packBackup({ profile, items, looks, photos }));
  return file;
}

/** Lets her choose an app: Drive, email. */
export async function sendBackup() {
  await Sharing.shareAsync((await makeBackup()).uri, { mimeType: zip, dialogTitle: 'Save your wardrobe backup' });
}

/** Puts it in Downloads and returns its name. Phones that cannot do that get the share menu, and null. */
export async function saveBackup(): Promise<string | null> {
  const file = await makeBackup();
  const name = (await vision.saveToDownloads?.(file.uri, file.name, zip)) ?? null;
  if (name) file.delete();
  else await Sharing.shareAsync(file.uri, { mimeType: zip, dialogTitle: 'Save your wardrobe backup' });
  return name;
}

/** Returns how many items came back, or null when she picked nothing. */
export async function openBackup(): Promise<number | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: ['application/zip', 'application/octet-stream'], copyToCacheDirectory: true });
  if (picked.canceled) return null;
  const file = new File(picked.assets[0].uri);
  const { profile, items, looks, photos } = unpackBackup(await file.bytes());
  for (const [name, bytes] of Object.entries(photos)) await writePhoto(name, bytes);
  mergeBackup(profile, items, looks);
  file.delete();
  return items.length;
}

export const whyItFailed = (e: unknown) => (e instanceof BackupError ? e.message : 'Something went wrong on this phone. Try again, or choose another place for the file.');
