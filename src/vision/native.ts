import { requireNativeModule } from 'expo';

export type Vision = {
  /** RGB bytes at exactly width x height; crop keeps proportions and cuts the middle, otherwise it stretches. */
  readPixels(uri: string, width: number, height: number, crop: boolean): Promise<Uint8Array>;
  /** Little-endian float32 bytes in and out. */
  runModel(modelUri: string, input: Uint8Array, shape: number[]): Promise<Uint8Array>;
  /** box: left, top, right, bottom as shares of the photo. */
  saveCutout(uri: string, mask: Uint8Array, maskWidth: number, maskHeight: number, box: number[], outUri: string, maxSize: number): Promise<{ width: number; height: number }>;
  release(): Promise<void>;
};

export const vision = requireNativeModule<Vision>('WardrobeVision');
