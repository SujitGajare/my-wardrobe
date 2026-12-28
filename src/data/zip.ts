import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import { photoName, readItem, readLook, readProfile, type Item, type Profile, type SavedLook } from './model';

/** A problem she can understand and act on; its message is shown as it is. */
export class BackupError extends Error {}

export type Backup = { profile: Profile; items: Item[]; looks: SavedLook[]; photos: Record<string, Uint8Array> };

export function packBackup({ profile, items, looks, photos }: Backup): Uint8Array {
  const files: Zippable = { 'wardrobe.json': strToU8(JSON.stringify({ app: 'my-wardrobe', version: 1, profile, items, looks })) };
  for (const [name, bytes] of Object.entries(photos)) files[`photos/${name}`] = [bytes, { level: 0 }]; // photos are already compressed
  return zipSync(files);
}

export function unpackBackup(bytes: Uint8Array): Backup {
  let data: any;
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
    data = JSON.parse(strFromU8(files['wardrobe.json']));
  } catch {
    throw new BackupError('This is not a My Wardrobe backup file.');
  }
  if (data?.app !== 'my-wardrobe') throw new BackupError('This is not a My Wardrobe backup file.');
  if (data.version !== 1) throw new BackupError('This backup is from a newer version of the app. Update the app and try again.');
  const photos: Record<string, Uint8Array> = {};
  for (const [path, content] of Object.entries(files)) {
    const name = path.replace(/^photos\//, '');
    if (path !== name && photoName.test(name)) photos[name] = content;
  }
  const items = (Array.isArray(data.items) ? data.items : [])
    .map(readItem)
    .filter((i: Item | null): i is Item => !!i && i.photo in photos)
    .map((i: Item) => (i.cutout && !(i.cutout in photos) ? { ...i, cutout: null, useOriginal: true } : i));
  const looks = (Array.isArray(data.looks) ? data.looks : []).map(readLook).filter((l: SavedLook | null): l is SavedLook => !!l);
  const profile = readProfile(data.profile) ?? readProfile({})!;
  if (profile.photo && !(profile.photo in photos)) profile.photo = null;
  return { profile, items, looks, photos };
}
