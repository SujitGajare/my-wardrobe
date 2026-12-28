import { useSyncExternalStore } from 'react';
import { analyse, cutOut } from '../vision/analyse';
import { forJewellery } from '../vision/color';
import { typeInfo } from './catalog';
import { kv } from './kv';
import { emptyProfile, readItem, readProfile, type Item, type Profile } from './model';
import { deleteAllPhotos, deletePhoto, importPhoto } from './photos';

type State = { items: Item[]; profile: Profile; started: boolean };

function load(): State {
  const state: State = { items: [], profile: emptyProfile, started: false };
  for (const [key, value] of kv.all()) {
    try {
      if (key === 'started') state.started = true;
      else if (key === 'profile') state.profile = readProfile(JSON.parse(value)) ?? emptyProfile;
      else if (key.startsWith('item:')) {
        const item = readItem(JSON.parse(value));
        if (item) state.items.push(item);
      }
    } catch {
      // One damaged entry must not lock her out of the rest.
    }
  }
  state.items.sort((a, b) => b.addedAt - a.addedAt);
  return state;
}

let state = load();
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export const getState = () => state;
export const useStore = <T>(pick: (s: State) => T): T =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => pick(state), () => pick(state));
export const useItem = (id: string | undefined) => useStore((s) => s.items.find((i) => i.id === id));

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function start() {
  kv.set('started', '1');
  set({ started: true });
}

export function saveProfile(change: Partial<Profile>) {
  const profile = { ...state.profile, ...change };
  kv.set('profile', JSON.stringify(profile));
  set({ profile });
}

/** Saves her photo with the background removed, or as it is when nothing stands out. */
export async function setProfilePhoto(uri: string) {
  const [photo, cut] = [`me-${newId()}.jpg`, `me-${newId()}.webp`];
  await importPhoto(uri, photo, 1000);
  const found = await cutOut(photo, cut, 700).catch(() => null);
  const old = state.profile.photo;
  saveProfile({ photo: found ? cut : photo });
  if (found) deletePhoto(photo);
  deletePhoto(old);
}

const put = (item: Item) => {
  kv.set(`item:${item.id}`, JSON.stringify(item));
  const rest = state.items.filter((i) => i.id !== item.id);
  set({ items: [...rest, item].sort((a, b) => b.addedAt - a.addedAt) });
};
export function updateItem(id: string, change: Partial<Item>) {
  const item = state.items.find((i) => i.id === id);
  if (item) put({ ...item, ...change });
}
export function removeItem(id: string) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  kv.remove(`item:${id}`);
  set({ items: state.items.filter((i) => i.id !== id) });
  deletePhoto(item.photo);
  deletePhoto(item.cutout);
}

/** Photos are worked on one at a time, so a cheap phone does not run out of memory. */
let queue: Promise<unknown> = Promise.resolve();
const work = (id: string) => (queue = queue.then(() => process(id)));

async function process(id: string) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  const name = `${id}-cut.webp`;
  try {
    const { hasCutout, types, colors: seen } = await analyse(item.photo, name);
    if (!state.items.some((i) => i.id === id)) return deletePhoto(name); // removed while it was being worked on
    const type = types[0];
    const colors = typeInfo(type).category === 'Jewellery' ? forJewellery(seen) : seen;
    updateItem(id, {
      status: 'ready', cutout: hasCutout ? name : null, useOriginal: !hasCutout,
      type, typeGuesses: types.slice(0, 3), color: colors[0] ?? 'multi', colorGuesses: colors.slice(0, 5), occasions: [...typeInfo(type).occasions],
    });
  } catch (e) {
    console.warn('Could not read the photo', e);
    updateItem(id, { status: 'ready', cutout: null, useOriginal: true }); // she can still label it by hand
  }
}

export async function addPhoto(uri: string): Promise<string> {
  const id = newId();
  const photo = `${id}.jpg`;
  await importPhoto(uri, photo);
  put({
    id, photo, cutout: null, useOriginal: false, status: 'working', checked: false, type: 'top', color: 'multi', fabric: null,
    occasions: [], typeGuesses: [], colorGuesses: [], worn: [], addedAt: Date.now(),
  });
  void work(id);
  return id;
}

/** Picks up photos that were still being worked on when the app was closed. */
export const resumeWork = () => state.items.filter((i) => i.status === 'working').forEach((i) => void work(i.id));

export function mergeBackup(profile: Profile | null, items: Item[]) {
  if (profile) saveProfile(profile);
  items.forEach(put);
  start();
  resumeWork();
}

export function deleteEverything() {
  kv.clear();
  deleteAllPhotos();
  set({ items: [], profile: emptyProfile, started: false });
}
