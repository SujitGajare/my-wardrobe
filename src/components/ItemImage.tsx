import { Image } from 'expo-image';
import type { StyleProp, ImageStyle } from 'react-native';
import { photoUri } from '../data/photos';
import type { Item } from '../data/model';

export const showsPhoto = (i: Item) => i.useOriginal || !i.cutout;

/** The cut-out, or the original photo in a rounded frame when she chose that or there is no cut-out. */
export function ItemImage({ item, style }: { item: Item; style: StyleProp<ImageStyle> }) {
  const original = showsPhoto(item);
  return (
    <Image source={{ uri: photoUri(original ? item.photo : item.cutout!) }} contentFit={original ? 'cover' : 'contain'} transition={150}
      style={[style, original && { borderRadius: 18 }]} />
  );
}
