import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemImage } from '../components/ItemImage';
import { font, hot, ink, row, sheet, white } from '../components/theme';
import { Button, NoticeSheet, Pill, RoundButton, Title, Txt, type Notice } from '../components/ui';
import { colors } from '../data/catalog';
import { addPhoto, removeItem, useStore } from '../data/store';

export default function Add() {
  const { top, bottom } = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  const [permission, ask] = useCameraPermissions();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  // Everything not yet checked, so photos from an earlier visit are not forgotten.
  const items = useStore((s) => s.items);
  const waiting = items.filter((i) => !i.checked);
  const working = waiting.filter((i) => i.status === 'working').length;

  const add = async (uris: string[]) => {
    let failed = 0;
    for (const uri of uris) await addPhoto(uri).catch(() => failed++);
    if (failed) setNotice({ title: failed === 1 ? 'One photo did not open' : `${failed} photos did not open`, text: 'The others were added. Please try again with a new photo.' });
  };
  const snap = async () => {
    if (busy || !ready) return;
    setBusy(true);
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      const shot = await camera.current?.takePictureAsync({ quality: 0.9 });
      if (shot) await add([shot.uri]);
    } catch {
      setNotice({ title: 'The photo did not work', text: 'Please try again.' });
    } finally {
      setBusy(false);
    }
  };
  const gallery = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 30, quality: 1 });
    if (r.canceled) return;
    setBusy(true);
    await add(r.assets.map((a) => a.uri));
    setBusy(false);
  };

  const message = !waiting.length ? 'Take the first photo' : working ? `Cutting out ${working} of ${waiting.length}` : `${waiting.length} ${waiting.length === 1 ? 'item' : 'items'} cut out`;

  return (
    <View style={{ flex: 1, backgroundColor: '#cbb9a2' }}>
      <View style={{ flex: 1, marginBottom: -34 }}>
        {permission?.granted ? (
          <CameraView ref={camera} style={{ flex: 1 }} facing="back" onCameraReady={() => setReady(true)} />
        ) : permission && (
          <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 32, gap: 14 }}>
            <Title size={30}>Photograph your clothes</Title>
            <Txt>Allow the camera to take photos here, or choose photos you already have from the gallery.</Txt>
            <Button title={permission.canAskAgain ? 'Allow the camera' : 'Open settings'} onPress={() => void (permission.canAskAgain ? ask() : Linking.openSettings())} />
          </View>
        )}
        {permission?.granted && <View pointerEvents="none" style={{ position: 'absolute', left: 34, right: 34, top: top + 76, bottom: 66, borderWidth: 3, borderColor: white, borderRadius: 30 }} />}
        <View style={[row, { position: 'absolute', top: top + 12, left: 20, right: 20, justifyContent: 'space-between' }]}>
          <RoundButton icon="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/wardrobe'))} />
          {permission?.granted && <Txt style={{ backgroundColor: ink, color: white, fontFamily: font.bold, fontSize: 14, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, overflow: 'hidden' }}>One item, laid flat, good light</Txt>}
          <View style={{ width: 44 }} />
        </View>
      </View>
      <View style={[sheet, { paddingHorizontal: 24, paddingTop: 20, paddingBottom: bottom + 18, gap: 14 }]}>
        <View style={[row, { justifyContent: 'space-between' }]}>
          <Pill title="Gallery" onPress={gallery} disabled={busy} style={{ width: 96, minHeight: 48 }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Take photo" disabled={!permission?.granted || !ready || busy} onPress={snap}
            style={({ pressed }) => ({ width: 82, height: 82, borderRadius: 41, borderWidth: 4, borderColor: ink, padding: 5, opacity: !permission?.granted || pressed ? 0.45 : 1 })}>
            <View style={{ flex: 1, borderRadius: 40, backgroundColor: hot, justifyContent: 'center' }}>{busy && <ActivityIndicator color={white} />}</View>
          </Pressable>
          <Pill title="Undo" disabled={!waiting.length || busy} onPress={() => removeItem(waiting[0].id)} style={{ width: 96, minHeight: 48 }} />
        </View>
        <View style={[row, { minHeight: 66, gap: 12 }]}>
          {!!waiting.length && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }} style={{ flexShrink: 1, flexGrow: 0 }}>
              {waiting.map((i) => (
                <View key={i.id} style={{ width: 66, height: 66, borderRadius: 18, backgroundColor: i.status === 'working' ? '#f3eef2' : colors[i.color].tint, alignItems: 'center', justifyContent: 'center' }}>
                  {i.status === 'working' ? <ActivityIndicator color={ink} /> : <ItemImage item={i} style={{ width: 56, height: 56 }} />}
                </View>
              ))}
            </ScrollView>
          )}
          <Txt accessibilityLiveRegion="polite" style={{ fontFamily: font.bold, fontSize: 15, flexShrink: 0, maxWidth: 150 }}>{message}</Txt>
        </View>
        <Button title="Check the labels" disabled={!waiting.length} onPress={() => router.replace('/check')} />
      </View>
      <NoticeSheet notice={notice} onClose={() => setNotice(null)} />
    </View>
  );
}
