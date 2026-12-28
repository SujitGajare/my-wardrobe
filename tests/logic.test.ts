import { describe, expect, it } from 'vitest';
import { cmToFeet, emptyProfile, itemName, lastWorn, parseHeight, parseWeight, readItem, type Item } from '../src/data/model';
import { packBackup, unpackBackup } from '../src/data/zip';
import { distance, forJewellery, guessColors, withPattern } from '../src/vision/color';
import { toMask } from '../src/vision/mask';

const item = (over: Partial<Item> = {}): Item => ({
  id: 'a1', photo: 'a1.jpg', cutout: 'a1-cut.webp', useOriginal: false, status: 'ready', checked: true, type: 'skirt', color: 'gold', fabric: 'Satin',
  occasions: ['Office'], unsure: false, typeGuesses: ['skirt'], colorGuesses: ['gold'], worn: ['2026-12-01'], addedAt: 5, ...over,
});

describe('profile input', () => {
  it('reads heights however she writes them', () => {
    expect(parseHeight('162', true)).toBe(162);
    expect(parseHeight('162,5 cm', true)).toBe(162.5);
    for (const t of ['5 ft 4 in', "5'4", '5 4']) expect(parseHeight(t, false)).toBe(162.6);
    expect(cmToFeet(162)).toBe('5 ft 4 in');
    expect(parseHeight('16', true)).toBeNull();
    expect(parseHeight('', false)).toBeNull();
  });
  it('reads weights', () => {
    expect(parseWeight('58', true)).toBe(58);
    expect(parseWeight('128', false)).toBe(58.1);
    expect(parseWeight('abc', true)).toBeNull();
  });
});

it('says when she last wore something', () => {
  expect(lastWorn([], '2026-12-28')).toBe('Not worn yet');
  expect(lastWorn(['2026-12-28'], '2026-12-28')).toBe('Worn today');
  expect(lastWorn(['2026-12-27'], '2026-12-28')).toBe('Worn yesterday');
  expect(lastWorn(['2026-11-16'], '2026-12-28')).toBe('Last worn 6 weeks ago');
});

it('names items', () => {
  expect(itemName(item())).toBe('Gold skirt');
  expect(itemName(item({ color: 'multi', type: 'tshirt' }))).toBe('Colourful t-shirt');
});

describe('backup', () => {
  const photos = { 'a1.jpg': new Uint8Array([1, 2, 3]), 'a1-cut.webp': new Uint8Array([4]) };
  it('comes back exactly as saved', () => {
    const profile = { ...emptyProfile, name: 'Meera', tone: 3, styles: ['Bold'] };
    const looks = [{ id: 'l1', items: ['a1'], name: 'Gold skirt', plan: 'office', savedAt: 7 }];
    expect(unpackBackup(packBackup({ profile, items: [item()], looks, photos }))).toEqual({ profile, items: [item()], looks, photos });
  });
  it('drops items without a photo and falls back when only the cut-out is missing', () => {
    const back = unpackBackup(packBackup({ profile: emptyProfile, items: [item(), item({ id: 'b2', photo: 'b2.jpg' })], looks: [], photos: { 'a1.jpg': photos['a1.jpg'] } }));
    expect(back.items).toEqual([item({ cutout: null, useOriginal: true })]);
  });
  it('refuses other files', () => expect(() => unpackBackup(new Uint8Array([1, 2, 3]))).toThrow('not a My Wardrobe backup'));
  it('never accepts file names that point elsewhere', () => {
    expect(readItem({ ...item(), photo: '../../evil.jpg' })).toBeNull();
    expect(readItem({ ...item(), cutout: '../x.webp' })?.cutout).toBeNull();
  });
});

describe('colour', () => {
  it('matches the published CIEDE2000 test pairs', () => {
    const pairs: [number[], number[], number][] = [
      [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425], [[50, 2.5, 0], [73, 25, -18], 27.1492], [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
      [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    ];
    for (const [a, b, d] of pairs) expect(Math.sqrt(distance(a as any, b as any, 1))).toBeCloseTo(d, 3);
  });
  it('offers silver and gold first for jewellery', () => {
    expect(forJewellery(['grey', 'black'])).toEqual(['silver', 'grey', 'black']);
    expect(forJewellery(['brown', 'gold'])).toEqual(['gold', 'brown']);
    expect(forJewellery(['teal', 'red', 'grey'])).toEqual(['teal', 'red', 'grey']);
  });
  it('sees a navy item on a white sheet', () => {
    const rgb = new Uint8Array(100 * 3);
    const alpha = new Uint8Array(100);
    for (let i = 0; i < 100; i++) {
      rgb.set(i < 50 ? [30, 35, 65] : [225, 225, 222], i * 3);
      alpha[i] = i < 50 ? 255 : 0;
    }
    expect(guessColors(rgb, alpha).colors[0]).toBe('navy');
  });
});

describe('cut-out', () => {
  it('finds the edges of the item', () => {
    const raw = new Float32Array(100 * 100);
    for (let y = 20; y < 60; y++) for (let x = 40; x < 70; x++) raw[y * 100 + x] = 0.98;
    const m = toMask(raw, 100)!;
    expect(m.box).toEqual([0.37, 0.17, 0.73, 0.63]);
    expect(m.alpha[30 * 100 + 50]).toBe(255);
    expect(m.alpha[0]).toBe(0);
  });
  it('gives up when nothing stands out', () => expect(toMask(new Float32Array(100 * 100).fill(0.01), 100)).toBeNull());
});

it('calls a mixed print many colours, but keeps the main colour of a dress with small flowers', () => {
  expect(withPattern({ colors: ['beige', 'grey', 'gold'], share: 0.5 }, 0.1)[0]).toBe('multi');
  expect(withPattern({ colors: ['navy', 'white', 'red'], share: 0.8 }, 0.1)).toEqual(['navy', 'white', 'multi', 'red']);
  expect(withPattern({ colors: ['green', 'brown'], share: 0.4 }, -0.1)).toEqual(['green', 'brown']);
});
