import { colorIds, colors, typeIds, typeInfo, type ColorId, type TypeId } from './catalog';

export type Item = {
  id: string;
  /** File names inside the photo folder, never full paths: the folder can move when the app updates. */
  photo: string;
  cutout: string | null;
  useOriginal: boolean;
  status: 'working' | 'ready';
  checked: boolean;
  type: TypeId;
  color: ColorId;
  fabric: string | null;
  occasions: string[];
  typeGuesses: TypeId[];
  /** The app could not tell its first two guesses apart and she has not settled it yet. */
  unsure: boolean;
  colorGuesses: ColorId[];
  /** Days she wore it, as YYYY-MM-DD, oldest first. */
  worn: string[];
  addedAt: number;
};

export type Profile = {
  name: string;
  heightCm: number | null;
  weightKg: number | null;
  metric: boolean;
  tone: number | null;
  styles: string[];
  photo: string | null;
};

/** A look she saved, as the ids of its items. */
export type SavedLook = { id: string; items: string[]; name: string; plan: string | null; savedAt: number };

export const emptyProfile: Profile = { name: '', heightCm: null, weightKg: null, metric: true, tone: null, styles: [], photo: null };

export const itemName = (i: Pick<Item, 'type' | 'color'>) => {
  const type = typeInfo(i.type).label;
  return i.color === 'multi' ? `Colourful ${type.toLowerCase()}` : `${colors[i.color].label} ${type.toLowerCase()}`;
};

export const photoName = /^[A-Za-z0-9_-]+\.(jpg|webp|png)$/;

const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => day(new Date());

export function lastWorn(worn: string[], now = today()): string {
  const last = worn.at(-1);
  if (!last) return 'Not worn yet';
  const days = Math.round((Date.parse(now) - Date.parse(last)) / 864e5);
  if (days <= 0) return 'Worn today';
  if (days === 1) return 'Worn yesterday';
  if (days < 14) return `Last worn ${days} days ago`;
  if (days < 60) return `Last worn ${Math.round(days / 7)} weeks ago`;
  return `Last worn ${Math.round(days / 30)} months ago`;
}

export const cmToFeet = (cm: number) => {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
};
const within = (n: number, lo: number, hi: number) => (Number.isFinite(n) && n >= lo && n <= hi ? n : null);

/** "162", "5 ft 4 in", "5'4" and "5 4" all work. Null when it is not a believable height. */
export function parseHeight(text: string, metric: boolean): number | null {
  const n = text.replace(',', '.').match(/\d+(\.\d+)?/g)?.map(Number);
  if (!n?.length) return null;
  if (metric) return within(n[0], 90, 230);
  return within(Math.round((n[0] * 12 + (n[1] ?? 0)) * 2.54 * 10) / 10, 90, 230);
}
export function parseWeight(text: string, metric: boolean): number | null {
  const n = parseFloat(text.replace(',', '.'));
  return within(metric ? n : Math.round(n * 0.45359237 * 10) / 10, 25, 300);
}

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T) => (list.includes(v as T) ? (v as T) : fallback);

/** Reads an item from storage or a backup file. Null when it has no usable photo. */
export function readItem(v: any): Item | null {
  if (!v || typeof v.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(v.id) || !photoName.test(v.photo)) return null;
  const type = oneOf(v.type, typeIds, 'top');
  return {
    id: v.id,
    photo: v.photo,
    cutout: typeof v.cutout === 'string' && photoName.test(v.cutout) ? v.cutout : null,
    useOriginal: v.useOriginal === true,
    status: v.status === 'working' ? 'working' : 'ready',
    checked: v.checked === true,
    type,
    color: oneOf(v.color, colorIds, 'multi'),
    fabric: typeof v.fabric === 'string' ? v.fabric : null,
    occasions: strings(v.occasions),
    unsure: v.unsure === true,
    typeGuesses: strings(v.typeGuesses).filter((x): x is TypeId => typeIds.includes(x as TypeId)),
    colorGuesses: strings(v.colorGuesses).filter((x): x is ColorId => colorIds.includes(x as ColorId)),
    worn: strings(v.worn).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort(),
    addedAt: typeof v.addedAt === 'number' ? v.addedAt : 0,
  };
}

export function readLook(v: any): SavedLook | null {
  const items = strings(v?.items);
  if (typeof v?.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(v.id) || !items.length) return null;
  return { id: v.id, items, name: typeof v.name === 'string' ? v.name : 'My look', plan: typeof v.plan === 'string' ? v.plan : null, savedAt: typeof v.savedAt === 'number' ? v.savedAt : 0 };
}

export function readProfile(v: any): Profile | null {
  if (!v || typeof v !== 'object') return null;
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  return {
    name: typeof v.name === 'string' ? v.name.slice(0, 60) : '',
    heightCm: num(v.heightCm),
    weightKg: num(v.weightKg),
    metric: v.metric !== false,
    tone: Number.isInteger(v.tone) && v.tone >= 0 && v.tone < 6 ? v.tone : null,
    styles: strings(v.styles),
    photo: typeof v.photo === 'string' && photoName.test(v.photo) ? v.photo : null,
  };
}
