import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LookBoard } from '../../components/LookBoard';
import { hot, ink, row, soft } from '../../components/theme';
import { Button, RoundButton, TextButton, Title, Txt } from '../../components/ui';
import { itemName, today, type Item } from '../../data/model';
import { removeLook, useStore, wear } from '../../data/store';
import { planById } from '../../outfits/occasions';

export default function SavedLookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const look = useStore((s) => s.looks.find((l) => l.id === id));
  const all = useStore((s) => s.items);
  const items = (look?.items ?? []).map((x) => all.find((i) => i.id === x)).filter((i): i is Item => !!i);
  const [worn, setWorn] = useState(() => items.length > 0 && items.every((i) => i.worn.at(-1) === today()));
  if (!look) return null;
  return (
    <View style={{ flex: 1, paddingTop: top + 12, paddingBottom: bottom + 10, paddingHorizontal: 24 }}>
      <View style={[row, { gap: 14, marginBottom: 16 }]}>
        <RoundButton icon="back" label="Back" onPress={() => router.back()} style={{ backgroundColor: '#f3eef2' }} />
        <Title size={28} numberOfLines={1} style={{ flex: 1 }}>{look.name}</Title>
      </View>
      <View style={{ alignItems: 'center' }}>
        <LookBoard items={items} width={Math.min(width - 48, (height - top - bottom - 330) * 0.75)} tint={look.plan ? planById(look.plan).tint : '#ffe0e6'} />
      </View>
      <Txt style={{ color: soft, marginTop: 14, fontSize: 15 }}>{items.map(itemName).join(', ')}</Txt>
      <View style={{ marginTop: 'auto' }}>
        <Button title={worn ? 'Chosen. Have a lovely time' : 'Wear this today'} color={worn ? hot : ink} onPress={() => { wear(look.items, !worn); setWorn(!worn); }} />
        <TextButton title="Remove from saved looks" onPress={() => { router.back(); removeLook(look.id); }} style={{ alignSelf: 'center' }} />
      </View>
    </View>
  );
}
