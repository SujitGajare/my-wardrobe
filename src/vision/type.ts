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

let vectors: Float32Array | null = null;

/** All kinds, best first, from the model's description of the photo. */
export function rankTypes(photo: Float32Array): TypeId[] {
  vectors ??= new Float32Array(Uint8Array.from(atob(labels.vectors), (c) => c.charCodeAt(0)).buffer);
  const best = new Map<string, { score: number; text: string }>();
  labels.rows.forEach(({ type, text }, r) => {
    let score = 0;
    for (let i = 0; i < labels.size; i++) score += vectors![r * labels.size + i] * photo[i];
    if (score > (best.get(type)?.score ?? -Infinity)) best.set(type, { score, text });
  });
  return [...best].sort((a, b) => b[1].score - a[1].score).map(([type, { text }]) => finer[text] ?? ids[type]);
}
