import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, NoticeSheet, TextButton, Title, Txt, type Notice } from '../components/ui';
import { openBackup, whyItFailed } from '../data/backup';
import { getState } from '../data/store';

// Placed on a 390 x 470 board that shrinks or grows with the screen.
const pieces: { source: number; x: number; y: number; w: number; h: number; turn?: string; z: number }[] = [
  { source: require('../../assets/welcome/dr48.webp'), x: 318, y: 205, w: 150, h: 230, turn: '8deg', z: 1 },
  { source: require('../../assets/welcome/sa3.webp'), x: -72, y: 300, w: 150, h: 150, turn: '-10deg', z: 1 },
  { source: require('../../assets/welcome/top21.webp'), x: -58, y: 60, w: 150, h: 150, turn: '-12deg', z: 1 },
  { source: require('../../assets/welcome/sk68.webp'), x: 76, y: 206, w: 240, h: 196, z: 2 },
  { source: require('../../assets/welcome/sh76.webp'), x: 92, y: 20, w: 214, h: 216, turn: '-3deg', z: 3 },
  { source: require('../../assets/welcome/fo166.webp'), x: 210, y: 376, w: 104, h: 92, z: 4 },
];

export default function Welcome() {
  // Read once: this screen stays underneath while she fills in her profile, and must not jump ahead then.
  const [started] = useState(() => getState().started);
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  if (started) return <Redirect href="/wardrobe" />;

  const scale = Math.min(width / 390, (height - top - bottom - 330) / 470);
  const restore = async () => {
    setBusy(true);
    try {
      if ((await openBackup()) !== null) router.replace('/wardrobe');
    } catch (e) {
      setNotice({ title: 'That file did not open', text: whyItFailed(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#ffb9c6', paddingTop: top, paddingBottom: bottom + 14, overflow: 'hidden' }}>
      <View style={{ flex: 1 }}>
        <View style={{ width: 390 * scale, height: 470 * scale, alignSelf: 'center' }}>
          {pieces.map((p) => (
            <Image key={p.x} source={p.source} contentFit="contain"
              style={{ position: 'absolute', left: p.x * scale, top: p.y * scale, width: p.w * scale, height: p.h * scale, zIndex: p.z, transform: [{ rotate: p.turn ?? '0deg' }] }} />
          ))}
        </View>
      </View>
      <View style={{ paddingHorizontal: 24 }}>
        <Title size={44}>Always know what to wear</Title>
        <Txt style={{ fontSize: 17, lineHeight: 24, marginTop: 12, marginBottom: 20 }}>Photograph what you own once. Say where you are going and get full outfits, picked for you.</Txt>
        <Button title="Start my wardrobe" onPress={() => router.push('/profile')} />
        <TextButton title={busy ? 'Opening your backup' : 'I have a backup'} onPress={restore} style={{ alignSelf: 'center' }} />
        <Txt style={{ textAlign: 'center', fontSize: 14 }}>Free, no account. We never see your photos.</Txt>
      </View>
      <NoticeSheet notice={notice} onClose={() => setNotice(null)} />
    </View>
  );
}
