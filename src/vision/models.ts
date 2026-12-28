import { Asset } from 'expo-asset';

const open = async (source: number) => {
  const asset = Asset.fromModule(source);
  await asset.downloadAsync(); // copies the bundled file to a readable place; nothing comes from the internet
  if (!asset.localUri) throw new Error('A model file is missing');
  return asset.localUri;
};
export const cutoutModel = () => open(require('../../assets/models/cutout.onnx'));
export const typeModel = () => open(require('../../assets/models/clothing-type.onnx'));
