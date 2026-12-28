import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { today } from './model';
import { readPhoto, writePhoto } from './photos';
import { getState, mergeBackup } from './store';
import { BackupError, packBackup, unpackBackup } from './zip';

/** Makes one file with everything and lets her choose where it goes: Drive, Files, email. */
export async function saveBackup() {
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
  await Sharing.shareAsync(file.uri, { mimeType: 'application/zip', dialogTitle: 'Save your wardrobe backup' });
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
