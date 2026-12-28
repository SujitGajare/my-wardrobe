import { requireNativeModule } from 'expo';

export type Vision = {
  /** RGB bytes at exactly width x height; crop keeps proportions and cuts the middle, otherwise it stretches. */
  readPixels(uri: string, width: number, height: number, crop: boolean): Promise<Uint8Array>;
  /** Little-endian float32 bytes in and out. */
  runModel(modelUri: string, input: Uint8Array, shape: number[]): Promise<Uint8Array>;
  /** box: left, top, right, bottom as shares of the photo. */
  saveCutout(uri: string, mask: Uint8Array, maskWidth: number, maskHeight: number, box: number[], outUri: string, maxSize: number): Promise<{ width: number; height: number }>;
  /** The name the file got in Downloads, or null when this phone cannot do that. Android only. */
  saveToDownloads?(uri: string, name: string, mimeType: string): Promise<string | null>;
  release(): Promise<void>;
};

export const vision = requireNativeModule<Vision>('WardrobeVision');
