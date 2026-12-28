import type { ColorId } from '../data/catalog';

const neutral = new Set<ColorId>(['black', 'white', 'grey', 'beige', 'brown', 'navy', 'silver', 'gold']);
export const isNeutral = (c: ColorId) => neutral.has(c);

// Pairs people reliably like together. Anything bold that is not here still works with a neutral.
const loved = new Set(
  ['blue gold', 'blue orange', 'blue yellow', 'blue pink', 'blue brown', 'blue beige', 'navy pink', 'navy yellow', 'navy orange', 'navy red', 'navy beige', 'navy gold', 'navy white', 'teal gold', 'teal pink', 'teal orange', 'teal maroon',
    'teal beige', 'green gold', 'green pink', 'green beige', 'green maroon', 'green white', 'green brown', 'red gold', 'red black', 'red white', 'red beige', 'maroon gold', 'maroon pink', 'maroon beige', 'maroon black', 'pink gold', 'pink grey',
    'pink orange', 'pink white', 'pink red', 'purple gold', 'purple yellow', 'purple silver', 'purple pink', 'purple green', 'yellow pink', 'yellow white', 'yellow grey', 'orange gold', 'orange pink', 'black gold', 'black white', 'black silver',
    'white gold', 'white beige', 'brown beige', 'brown white', 'grey white', 'grey navy', 'white blue'].map((x) => x.split(' ').sort().join(' ')),
);
const clash = new Set(['red green', 'red orange', 'red purple', 'orange purple', 'orange maroon', 'brown black', 'navy black', 'green blue', 'yellow orange', 'teal red'].map((x) => x.split(' ').sort().join(' ')));

/** 1 lovely, 0 fine, -1 fights. */
export function pair(a: ColorId, b: ColorId): number {
  if (a === 'multi' || b === 'multi') return a === b ? -1 : isNeutral(a) || isNeutral(b) ? 0.7 : -0.2;
  const key = [a, b].sort().join(' ');
  if (loved.has(key)) return 1;
  if (clash.has(key)) return -0.8;
  if (a === b) return isNeutral(a) ? 0.3 : 0.5; // one colour head to toe looks deliberate
  if (isNeutral(a) && isNeutral(b)) return 0.4;
  if (isNeutral(a) || isNeutral(b)) return 0.6;
  return -0.2;
}

// Colours that lift the face, by the six skin tones of the profile screen, light to deep.
const lift: ColorId[][] = [
  ['navy', 'blue', 'green', 'maroon', 'pink', 'purple', 'teal'],
  ['navy', 'teal', 'green', 'maroon', 'pink', 'blue', 'red'],
  ['gold', 'teal', 'green', 'red', 'blue', 'maroon', 'orange', 'pink'],
  ['gold', 'red', 'teal', 'blue', 'maroon', 'pink', 'orange', 'yellow', 'green'],
  ['yellow', 'orange', 'white', 'red', 'blue', 'gold', 'pink', 'purple'],
  ['yellow', 'white', 'orange', 'pink', 'blue', 'gold', 'red', 'purple', 'teal'],
];
export const flatters = (tone: number | null, c: ColorId) => tone !== null && lift[tone].includes(c);
