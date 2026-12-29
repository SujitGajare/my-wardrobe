import { expect, it } from 'vitest';
import labels from '../src/vision/labels.json';
import { heelScore, rankTypes } from '../src/vision/type';

const floats = (text: string) => new Float32Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
const heel = floats(labels.heel);
const size2 = heel.reduce((s, v) => s + v * v, 0);
/** The description of one phrase, moved until the heel check gives exactly this score. */
const photo = (text: string, score: number) => {
  const row = labels.rows.findIndex((r) => r.text === text);
  const v = floats(labels.vectors).slice(row * labels.size, (row + 1) * labels.size);
  const by = (score - heelScore(v)) / size2;
  return v.map((x, i) => x + heel[i] * by);
};

it('calls a shoe with a clear heel heels, even when it reads like flats', () => {
  const { types, unsure } = rankTypes(photo('a pair of flat shoes', 1.8));
  expect(types.slice(0, 2)).toEqual(['heels', 'flats']);
  expect(unsure).toBe(false);
});
it('asks heels or flats when the heel is not clear', () => {
  for (const s of [0.5, -0.5]) {
    const { types, unsure } = rankTypes(photo('a pair of flat shoes', s));
    expect(types.slice(0, 2).sort()).toEqual(['flats', 'heels']);
    expect(unsure).toBe(true);
  }
});
it('keeps clear flats as flats and leaves other clothes alone', () => {
  const flats = rankTypes(photo('a pair of flat shoes', -3)).types;
  expect(flats[0]).toBe('flats');
  expect(new Set(flats).size).toBe(flats.length);
  expect(rankTypes(photo('a skirt', 2)).types[0]).toBe('skirt');
});
