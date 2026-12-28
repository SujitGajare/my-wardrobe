export const MASK = 320;

/** RGB bytes to the layout the models expect: one plane per channel, centred on the usual photo averages. */
export function toInput(rgb: Uint8Array, mean: number[], std: number[]): Uint8Array {
  const n = rgb.length / 3;
  const out = new Float32Array(rgb.length);
  for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) out[c * n + i] = (rgb[i * 3 + c] / 255 - mean[c]) / std[c];
  return new Uint8Array(out.buffer);
}

export const toFloats = (bytes: Uint8Array) => new Float32Array(bytes.slice().buffer);

export type Mask = { alpha: Uint8Array; box: [number, number, number, number]; share: number };

/** Turns the model's answer into 0..255 and finds the item's edges. Null when nothing stands out. */
export function toMask(raw: Float32Array, size = MASK): Mask | null {
  const n = size * size;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < n; i++) {
    if (raw[i] < lo) lo = raw[i];
    if (raw[i] > hi) hi = raw[i];
  }
  const alpha = new Uint8Array(n);
  let [l, t, r, b, solid] = [size, size, -1, -1, 0];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const v = (raw[i] - lo) / (hi - lo + 1e-6);
      // Clears the faint haze around an item and firms up its inside.
      const a = Math.min(1, Math.max(0, (v - 0.12) / 0.7));
      alpha[i] = Math.round(a * 255);
      if (a > 0.1) {
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < t) t = y;
        if (y > b) b = y;
      }
      if (a > 0.6) solid++;
    }
  const share = solid / n;
  if (hi < 0.3 || share < 0.004) return null;
  const pad = 3;
  return { alpha, share, box: [Math.max(0, l - pad) / size, Math.max(0, t - pad) / size, Math.min(size, r + 1 + pad) / size, Math.min(size, b + 1 + pad) / size] };
}
