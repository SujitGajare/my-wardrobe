import { photoUri } from '../data/photos';
import { typeInfo, type ColorId, type TypeId } from '../data/catalog';
import { forJewellery, guessColors, withPattern } from './color';
import { MASK, toFloats, toInput, toMask, type Mask } from './mask';
import { cutoutModel, typeModel } from './models';
import { vision } from './native';
import { patternScore, rankTypes } from './type';

const SAMPLE = 80;

async function findItem(uri: string): Promise<Mask | null> {
  const rgb = await vision.readPixels(uri, MASK, MASK, false);
  const input = toInput(rgb, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]);
  return toMask(toFloats(await vision.runModel(await cutoutModel(), input, [1, 3, MASK, MASK])));
}

const outTarget = (name: string) => (process.env.EXPO_OS === 'web' ? name : photoUri(name));

/** Cuts one photo out and saves it. False when no item stands out from the background. */
export async function cutOut(photo: string, out: string, maxSize = 900) {
  const mask = await findItem(photoUri(photo));
  if (mask) await vision.saveCutout(photoUri(photo), mask.alpha, MASK, MASK, mask.box, outTarget(out), maxSize);
  return mask;
}

export type Analysis = { hasCutout: boolean; types: TypeId[]; unsure: boolean; colors: ColorId[] };

const canBePatterned = ['Tops', 'Bottoms', 'Dresses', 'Layers', 'Bags'];

/** Everything the app guesses about one photo. The type is read from the original photo: phase 1 showed the cut-out does worse. */
export async function analyse(photo: string, cutoutName: string): Promise<Analysis> {
  const uri = photoUri(photo);
  const mask = await cutOut(photo, cutoutName);
  const pixels = await vision.readPixels(uri, 224, 224, true);
  const input = toInput(pixels, [0.48145466, 0.4578275, 0.40821073], [0.26862954, 0.26130258, 0.27577711]);
  const described = toFloats(await vision.runModel(await typeModel(), input, [1, 3, 224, 224]));
  const { types, unsure } = rankTypes(described);

  const small = await vision.readPixels(uri, SAMPLE, SAMPLE, false);
  const alpha = new Uint8Array(SAMPLE * SAMPLE).fill(255);
  if (mask) {
    const step = MASK / SAMPLE;
    for (let y = 0; y < SAMPLE; y++) for (let x = 0; x < SAMPLE; x++) alpha[y * SAMPLE + x] = mask.alpha[Math.floor((y + 0.5) * step) * MASK + Math.floor((x + 0.5) * step)];
  }
  const seen = guessColors(small, alpha);
  const { category } = typeInfo(types[0]);
  const colors = category === 'Jewellery' ? forJewellery(seen.colors) : canBePatterned.includes(category) && mask ? withPattern(seen, patternScore(described)) : seen.colors;
  return { hasCutout: !!mask, types, unsure, colors };
}
