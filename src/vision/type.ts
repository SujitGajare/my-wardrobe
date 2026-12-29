import type { TypeId } from '../data/catalog';
import labels from './labels.json';

const ids: Record<string, TypeId> = {
  top: 'top', shirt: 'shirt', dress: 'dress', skirt: 'skirt', trousers: 'trousers', shorts: 'shorts', jacket: 'jacket', hat: 'hat',
  saree: 'saree', 'saree blouse': 'sareeBlouse', kurta: 'kurta', lehenga: 'lehenga', scarf: 'scarf', bangle: 'bangles', necklace: 'necklace',
  earrings: 'earrings', 'nose pin': 'nosePin', ring: 'ring', heels: 'heels', sandals: 'sandals', boots: 'boots', shoes: 'flats', bag: 'bag',
  belt: 'belt', watch: 'watch', sunglasses: 'sunglasses',
};
// Once the kind is known, its best matching phrase can name it more exactly.
const finer: Record<string, TypeId> = {
  'a t-shirt': 'tshirt', 'a sweater': 'sweater', 'a cardigan': 'sweater', 'a pair of jeans': 'jeans', leggings: 'leggings', 'a coat': 'coat', 'a dupatta': 'dupatta', sneakers: 'trainers',
};

const unpack = (text: string) => new Float32Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
const table = { types: null as Float32Array | null, patterned: null as Float32Array | null, plain: null as Float32Array | null, heel: null as Float32Array | null };

/** How well the photo fits one row of phrases. */
function match(rows: Float32Array, r: number, photo: Float32Array) {
  let score = 0;
  for (let i = 0; i < labels.size; i++) score += rows[r * labels.size + i] * photo[i];
  return score;
}
const bestOf = (rows: Float32Array, photo: Float32Array) => Math.max(...Array.from({ length: rows.length / labels.size }, (_, r) => match(rows, r, photo)));

/** Above 0 leans patterned, below 0 leans plain. */
export function patternScore(photo: Float32Array): number {
  table.patterned ??= unpack(labels.patterned);
  table.plain ??= unpack(labels.plain);
  return bestOf(table.patterned, photo) - bestOf(table.plain, photo);
}

const lowShoes = ['heels', 'shoes', 'sandals'];
const name = ([type, { text }]: [string, { score: number; text: string }]) => finer[text] ?? ids[type];

/**
 * Above 0 is a shoe with a heel. Trained on 162 heels and 385 other shoes from Open Images and 242 shoe photos taken at home.
 * On home photos it had not seen, it found about 25 of 26 heels and took 3 of 216 other shoes for heels; every heel scored above -1.
 */
export function heelScore(photo: Float32Array): number {
  table.heel ??= unpack(labels.heel);
  return match(table.heel, 0, photo) + labels.heelBias;
}

/**
 * All kinds, best first, from the model's description of the photo.
 * Shoes get a second look, because the phrases alone took 11 of 26 real pairs of heels for flats or sandals.
 * Otherwise unsure when the first two are nearly equal: on 278 real photos that is 1 in 6, and holds 2 of every 3 mistakes.
 */
export function rankTypes(photo: Float32Array): { types: TypeId[]; unsure: boolean } {
  table.types ??= unpack(labels.vectors);
  const best = new Map<string, { score: number; text: string }>();
  labels.rows.forEach(({ type, text }, r) => {
    const score = match(table.types!, r, photo);
    if (score > (best.get(type)?.score ?? -Infinity)) best.set(type, { score, text });
  });
  const ranked = [...best].sort((a, b) => b[1].score - a[1].score);
  if (lowShoes.includes(ranked[0][0])) {
    const heel = heelScore(photo);
    const other = ranked.find(([type]) => type !== 'heels' && lowShoes.includes(type))!;
    const pair = [['heels', best.get('heels')!] as (typeof ranked)[number], other];
    if (heel <= 0) pair.reverse();
    // With flats against sandals left close, those two are the question, not heels.
    const close = Math.abs(heel) < 1;
    if (heel > 0 || close) ranked.splice(0, ranked.length, ...pair, ...ranked.filter((r) => !pair.includes(r) && r[0] !== 'heels'));
    else ranked.sort((a, b) => Number(a[0] === 'heels') - Number(b[0] === 'heels') || b[1].score - a[1].score);
    if (heel > 0 || close) return { types: ranked.map(name), unsure: close };
  }
  return { types: ranked.map(name), unsure: ranked[0][1].score - ranked[1][1].score < 0.02 };
}
