import type { ColorId } from '../data/catalog';

type Lab = [number, number, number];

export function toLab(r: number, g: number, b: number): Lab {
  const lin = (v: number) => ((v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92);
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.412453 * R + 0.35758 * G + 0.180423 * B) / 0.95047);
  const y = f(0.212671 * R + 0.71516 * G + 0.072169 * B);
  const z = f((0.019334 * R + 0.119193 * G + 0.950227 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** CIEDE2000, squared, with lightness counting less so that folds and shadows do not change the colour. */
export function distance([L1, a1, b1]: Lab, [L2, a2, b2]: Lab, kL = 1.6): number {
  const rad = Math.PI / 180;
  const cm7 = ((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2) ** 7;
  const G = 0.5 * (1 - Math.sqrt(cm7 / (cm7 + 25 ** 7)));
  const [p1, p2] = [a1 * (1 + G), a2 * (1 + G)];
  const [C1, C2] = [Math.hypot(p1, b1), Math.hypot(p2, b2)];
  const angle = (b: number, a: number) => (a === 0 && b === 0 ? 0 : (Math.atan2(b, a) / rad + 360) % 360);
  const [h1, h2] = [angle(b1, p1), angle(b2, p2)];
  let dh = h2 - h1;
  let h = h1 + h2;
  if (C1 * C2 === 0) dh = 0;
  else {
    if (Math.abs(h1 - h2) > 180) h += h < 360 ? 360 : -360;
    if (dh > 180) dh -= 360;
    if (dh < -180) dh += 360;
    h /= 2;
  }
  const dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh / 2) * rad);
  const L = (L1 + L2) / 2;
  const C = (C1 + C2) / 2;
  const T = 1 - 0.17 * Math.cos((h - 30) * rad) + 0.24 * Math.cos(2 * h * rad) + 0.32 * Math.cos((3 * h + 6) * rad) - 0.2 * Math.cos((4 * h - 63) * rad);
  const SL = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2);
  const [SC, SH] = [1 + 0.045 * C, 1 + 0.015 * C * T];
  const C7 = C ** 7;
  const RT = -2 * Math.sqrt(C7 / (C7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((h - 275) / 25) ** 2)) * rad);
  const [l, c, hh] = [(L2 - L1) / (kL * SL), (C2 - C1) / SC, dH / SH];
  return l * l + c * c + hh * hh + RT * c * hh;
}

// Reference shades tuned on real photos in phase 1. Several shades can lead to one colour name.
const shades: [ColorId, number, number, number][] = [
  ['black', 28, 27, 28], ['white', 240, 240, 238], ['grey', 135, 135, 135], ['grey', 190, 190, 195], ['grey', 195, 195, 195], ['grey', 75, 76, 78],
  ['red', 190, 35, 40], ['maroon', 105, 25, 40], ['pink', 235, 130, 165], ['pink', 220, 30, 115], ['orange', 235, 120, 30], ['yellow', 240, 210, 50],
  ['gold', 190, 145, 60], ['beige', 238, 228, 205], ['beige', 215, 195, 165], ['brown', 105, 65, 40], ['brown', 62, 44, 38],
  ['green', 40, 130, 65], ['green', 30, 65, 45], ['green', 150, 205, 140], ['green', 95, 95, 50], ['teal', 20, 130, 135],
  ['blue', 150, 190, 220], ['blue', 40, 85, 180], ['navy', 32, 36, 62], ['purple', 100, 50, 110], ['purple', 190, 165, 205],
];
const refs = shades.map(([id, r, g, b]) => ({ id, lab: toLab(r, g, b) }));

const percentile = (v: number[], p: number) => v.sort((a, b) => a - b)[Math.floor((v.length - 1) * p)];

/**
 * Best guesses first. rgb and alpha are the same size.
 * A pale sheet or wall behind the item is used as the white reference, which corrects yellow indoor light.
 */
export function guessColors(rgb: Uint8Array, alpha: Uint8Array): { colors: ColorId[]; /** How much of the item the first colour covers, 0 to 1. */ share: number } {
  const n = alpha.length;
  const gain = [1, 1, 1];
  const back: number[][] = [[], [], []];
  for (let i = 0; i < n; i++) if (alpha[i] < 30) for (let c = 0; c < 3; c++) back[c].push(rgb[i * 3 + c]);
  if (back[0].length > n * 0.03) {
    const w = back.map((v) => percentile(v, 0.9));
    const [L, a, b] = toLab(w[0], w[1], w[2]);
    if (L > 65 && Math.max(Math.abs(a), Math.abs(b)) < 14) {
      const mean = (w[0] + w[1] + w[2]) / 3;
      const lift = Math.min(1.25, 235 / Math.max(...w));
      for (let c = 0; c < 3; c++) gain[c] = (mean / w[c]) * lift;
    }
  }
  const votes = new Map<ColorId, number>();
  for (let i = 0; i < n; i++) {
    if (alpha[i] <= 200) continue;
    const px = toLab(Math.min(255, rgb[i * 3] * gain[0]), Math.min(255, rgb[i * 3 + 1] * gain[1]), Math.min(255, rgb[i * 3 + 2] * gain[2]));
    let best = refs[0];
    let min = Infinity;
    for (const r of refs) {
      const d = distance(px, r.lab);
      if (d < min) [min, best] = [d, r];
    }
    votes.set(best.id, (votes.get(best.id) ?? 0) + (best.id === 'grey' || best.id === 'black' ? 0.8 : 1));
  }
  const ranked = [...votes].sort((a, b) => b[1] - a[1]);
  const total = ranked.reduce((sum, [, v]) => sum + v, 0);
  return { colors: ranked.map(([id]) => id), share: total ? ranked[0][1] / total : 1 };
}

/** A print with no clear main colour is "Many colours"; a print on one main colour keeps that colour and only offers it. */
export function withPattern({ colors, share }: { colors: ColorId[]; share: number }, pattern: number): ColorId[] {
  if (pattern > 0.035 && share < 0.66) return ['multi', ...colors];
  if (pattern > 0) return [...colors.slice(0, 2), 'multi', ...colors.slice(2)];
  return colors;
}

/** Shiny metal photographs as grey or brown, so jewellery is offered as silver or gold first. */
export function forJewellery(guesses: ColorId[]): ColorId[] {
  const metal: Partial<Record<ColorId, ColorId>> = { grey: 'silver', white: 'silver', brown: 'gold', yellow: 'gold', beige: 'gold' };
  return [...new Set(guesses.flatMap((c, i) => (i < 2 && metal[c] ? [metal[c], c] : [c])))];
}
