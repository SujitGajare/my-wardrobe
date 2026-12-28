import { describe, expect, it } from 'vitest';
import { typeInfo, type TypeId } from '../src/data/catalog';
import { emptyProfile, type Item } from '../src/data/model';
import { goesWith, suggest, verdict } from '../src/outfits/engine';
import { mainPlans, morePlans, planById } from '../src/outfits/occasions';
import { make, sample } from './wardrobe';

const today = '2026-12-28';
const me = { ...emptyProfile, tone: 3, heightCm: 162, styles: ['Traditional', 'Bold'] };
const has = (l: { items: Item[] }, ...t: TypeId[]) => l.items.some((i) => t.includes(i.type));

describe('suggested looks', () => {
  it('gives three different, complete looks for every occasion, best first', () => {
    for (const plan of [...mainPlans, ...morePlans('IN'), ...morePlans('US')]) {
      const looks = suggest(sample, plan, me, today);
      expect(looks, plan.id).toHaveLength(3);
      expect(looks.map((l) => l.score)).toEqual(looks.map((l) => l.score).sort((a, b) => b - a));
      expect(new Set(looks.map((l) => l.key)).size).toBe(3);
      for (const l of looks) {
        expect(l.items.filter((i) => typeInfo(i.type).category === 'Shoes'), plan.id).toHaveLength(1);
        expect(new Set(l.items.map((i) => i.id)).size).toBe(l.items.length);
        expect(l.missing).toBeNull();
        expect(l.reasons).toHaveLength(2);
      }
      expect(new Set(looks.flatMap((l) => l.reasons)).size, plan.id).toBeGreaterThanOrEqual(5);
    }
  });
  it('dresses for the occasion', () => {
    const at = (id: string) => suggest(sample, planById(id), me, today);
    at('wedding').forEach((l) => expect(has(l, 'saree', 'lehenga')).toBe(true));
    at('office').forEach((l) => expect(has(l, 'saree', 'shorts', 'trainers', 'lehenga')).toBe(false));
    at('everyday').forEach((l) => expect(has(l, 'heels', 'saree')).toBe(false));
  });
  it('never wears a saree without its blouse, or trainers with it', () => {
    for (const p of mainPlans) for (const l of suggest(sample, p, me, today)) if (has(l, 'saree')) expect(has(l, 'sareeBlouse') && !has(l, 'trainers')).toBe(true);
  });
  it('says what is missing instead of guessing', () => {
    const [l] = suggest([make('s', 'saree', 'red'), make('h', 'heels', 'gold')], planById('wedding'), me, today);
    expect(l.missing).toBe('a blouse for this saree');
    expect(suggest([make('d', 'dress', 'red')], planById('party'), me, today)[0].missing).toBe('shoes');
  });
  it('is honest when her clothes are simpler than the occasion', () => {
    const [l] = suggest([make('t', 'tshirt', 'white'), make('j', 'jeans', 'blue'), make('f', 'flats', 'black')], planById('wedding'), me, today);
    expect(l.simple).toBe(true);
    expect(l.reasons[0]).toMatch(/closest match/);
    expect(suggest(sample, planById('wedding'), me, today).some((x) => x.simple)).toBe(false);
  });
  it('shows fewer looks from a small wardrobe, and none from an empty one', () => {
    expect(suggest([make('t', 'top', 'white'), make('j', 'jeans', 'blue'), make('f', 'flats', 'black')], planById('everyday'), me, today)).toHaveLength(1);
    expect(suggest([], planById('office'), me, today)).toEqual([]);
    expect(suggest([make('b', 'bag', 'red')], planById('office'), me, today)).toEqual([]);
  });
  it('rests what she wore yesterday', () => {
    const best = suggest(sample, planById('office'), me, today)[0];
    const worn = sample.map((i) => (best.items.includes(i) ? { ...i, worn: ['2026-12-27'] } : i));
    expect(suggest(worn, planById('office'), me, today)[0].items[0].id).not.toBe(best.items[0].id);
  });
  it('listens to what she likes', () => {
    const third = suggest(sample, planById('office'), me, today)[2];
    const taste = Object.fromEntries(third.items.map((i) => [i.id, 4]));
    const after = suggest(sample, planById('office'), me, today, taste);
    expect(after.findIndex((l) => l.items[0].id === third.items[0].id)).toBeLessThan(2);
  });
  it('stays quick with a very large wardrobe', () => {
    const big = Array.from({ length: 12 }, (_, k) => sample.map((i) => ({ ...i, id: `${i.id}${k}` }))).flat();
    const t = performance.now();
    suggest(big, planById('office'), me, today);
    expect(performance.now() - t).toBeLessThan(400);
  });
});

it('offers local occasions', () => {
  expect(morePlans('IN').map((p) => p.id)).toContain('haldi');
  expect(morePlans('US').map((p) => p.id)).toContain('thanksgiving');
  expect(morePlans('').map((p) => p.id)).not.toContain('haldi');
});

it('finds partners for one item', () => {
  const list = goesWith(sample.find((i) => i.id === 'goldSkirt')!, sample);
  expect(list).toHaveLength(3);
  expect(list.some((i) => ['dress', 'saree', 'skirt', 'trousers'].includes(i.type))).toBe(false);
});

it('judges a look the same on both outfit screens', () => {
  let seen = 0;
  for (const plan of [...mainPlans, ...morePlans('IN')])
    for (const l of suggest(sample, plan, { ...me, styles: [] }, today)) {
      if (l.reasons.some((r) => r.endsWith('are made for each other.'))) {
        seen++;
        expect(verdict(l.items, me)).toBe('Made for each other');
      }
    }
  expect(seen).toBeGreaterThan(3);
  const blueGold = [make('a', 'shirt', 'blue'), make('b', 'skirt', 'gold'), make('c', 'flats', 'green'), make('d', 'bag', 'red')];
  expect(verdict(blueGold, me)).toBe('Made for each other');
});

it('does not call shoes comfortable while their type is unsure', () => {
  const shoe = { ...make('f', 'flats', 'green'), unsure: true };
  const looks = suggest([make('t', 'shirt', 'blue'), make('s', 'trousers', 'grey'), make('t2', 'top', 'white'), make('s2', 'skirt', 'black'), shoe], planById('office'), emptyProfile, today);
  expect(looks.length).toBeGreaterThan(1);
  looks.forEach((l) => expect(l.reasons.join()).not.toMatch(/omfortable shoes/));
});
