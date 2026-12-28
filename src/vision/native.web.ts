import { setPhoto } from '../data/photos.web';
import type { Vision } from './native';

// Same three jobs in the browser, so the screens and the photo logic can be checked without a phone.
const load = async (uri: string) => createImageBitmap(await (await fetch(uri)).blob());
const sessions = new Map<string, Promise<any>>();

export const vision: Vision = {
  async readPixels(uri, w, h, crop) {
    const img = await load(uri);
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    if (crop) {
      const s = Math.max(w / img.width, h / img.height);
      ctx.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
    } else ctx.drawImage(img, 0, 0, w, h);
    const rgba = ctx.getImageData(0, 0, w, h).data;
    const out = new Uint8Array(w * h * 3);
    for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) out[i * 3 + c] = rgba[i * 4 + c];
    return out;
  },
  async runModel(modelUri, input, shape) {
    const ort = (globalThis as any).ort;
    if (!sessions.has(modelUri)) sessions.set(modelUri, ort.InferenceSession.create(modelUri));
    const session = await sessions.get(modelUri)!;
    const floats = new Float32Array(input.buffer, input.byteOffset, input.byteLength / 4);
    const result = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', floats, shape) });
    const data: Float32Array = result[session.outputNames[0]].data;
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  },
  async saveCutout(uri, mask, mw, mh, box, outUri, maxSize) {
    const img = await load(uri);
    const m = new OffscreenCanvas(mw, mh);
    const rgba = new ImageData(mw, mh);
    for (let i = 0; i < mask.length; i++) rgba.data[i * 4 + 3] = mask[i];
    m.getContext('2d')!.putImageData(rgba, 0, 0);
    const [x, y] = [box[0] * img.width, box[1] * img.height];
    const [w, h] = [(box[2] - box[0]) * img.width, (box[3] - box[1]) * img.height];
    const s = Math.min(1, maxSize / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * s);
    canvas.height = Math.round(h * s);
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(s, 0, 0, s, -x * s, -y * s);
    ctx.drawImage(m, 0, 0, img.width, img.height);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(img, 0, 0);
    setPhoto(outUri, canvas.toDataURL('image/webp', 0.88));
    return { width: canvas.width, height: canvas.height };
  },
  async release() {},
};
