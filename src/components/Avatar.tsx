import { Image } from 'expo-image';
import { View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { skinTones } from '../data/catalog';
import { photoUri } from '../data/photos';

/** Her photo with the background removed, or a drawing in her skin tone until she adds one. */
export function Avatar({ size, photo, tone }: { size: number; photo: string | null; tone: number | null }) {
  const skin = skinTones[tone ?? 2];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Your picture" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#ffd3a8', overflow: 'hidden' }}>
      {photo ? (
        <Image source={{ uri: photoUri(photo) }} style={{ width: size, height: size }} contentFit="cover" contentPosition="top" />
      ) : (
        <Svg width={size} height={size} viewBox="0 0 120 120">
          <Path d="M60 14c-23 0-33 17-32 39 1 20-6 28-12 38 16 12 72 12 88 0-6-10-13-18-12-38 1-22-9-39-32-39z" fill="#2a1420" />
          <Path d="M49 66h22v20c0 8-22 8-22 0z" fill={skin} />
          <Path d="M49 72c5 7 17 7 22 0v5c-6 7-16 7-22 0z" fill="#000" opacity={0.14} />
          <Ellipse cx={60} cy={50} rx={18.5} ry={23} fill={skin} />
          <Path d="M60 24c-14 0-21 10-20 26 5-9 12-14 22-16 6 5 13 8 18 16 1-16-6-26-20-26z" fill="#2a1420" />
          <Path d="M10 122c2-25 18-32 39-36 5 8 17 8 22 0 21 4 37 11 39 36z" fill="#d81e6a" />
        </Svg>
      )}
    </View>
  );
}
