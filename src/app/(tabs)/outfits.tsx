import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemImage } from '../../components/ItemImage';
import { font, soft } from '../../components/theme';
import { Button, TextButton, Title, Txt } from '../../components/ui';
import { today } from '../../data/model';
import { useStore } from '../../data/store';
import { suggest } from '../../outfits/engine';
import { mainPlans, morePlans } from '../../outfits/occasions';

export default function Outfits() {
  const { top } = useSafeAreaInsets();
  const items = useStore((s) => s.items);
  const profile = useStore((s) => s.profile);
  const taste = useStore((s) => s.taste);
  const [more, setMore] = useState(false);
  const extra = useMemo(() => morePlans(), []);
  // Each tile shows the main piece of her best look for that occasion.
  const covers = useMemo(() => mainPlans.map((p) => suggest(items, p, profile, today(), taste, 1)[0]?.items[0]), [items, profile, taste]);
  const open = (plan: string) => router.push({ pathname: '/looks/[plan]', params: { plan } });

  if (!covers.some(Boolean))
    return (
      <View style={{ flex: 1, backgroundColor: '#cbbdf7', paddingTop: top, justifyContent: 'center', paddingHorizontal: 32, gap: 14 }}>
        <Title size={38}>A few more pieces first</Title>
        <Txt style={{ marginBottom: 6 }}>Add a dress, or a top and something to wear with it, and shoes. Then the app can pick full outfits for you.</Txt>
        <Button title="Add my clothes" onPress={() => router.push('/add')} />
      </View>
    );

  return (
    <ScrollView contentContainerStyle={{ paddingTop: top + 18, paddingHorizontal: 20, paddingBottom: 20 }}>
      <Title size={38}>Where are you going?</Title>
      <Txt style={{ color: soft, marginTop: 6, marginBottom: 14 }}>We pick the outfits. You just choose one.</Txt>
      {more ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {extra.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" onPress={() => open(p.id)} style={({ pressed }) => ({ minHeight: 56, borderRadius: 28, paddingHorizontal: 22, justifyContent: 'center', backgroundColor: p.tint, opacity: pressed ? 0.7 : 1 })}>
              <Txt style={{ fontFamily: font.bold, fontSize: 17 }}>{p.label}</Txt>
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {mainPlans.map((p, n) => (
            <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.label} onPress={() => open(p.id)}
              style={({ pressed }) => ({ width: '48.3%', height: 172, borderRadius: 30, backgroundColor: p.tint, overflow: 'hidden', opacity: pressed ? 0.8 : 1 })}>
              {covers[n] && <ItemImage item={covers[n]} style={{ position: 'absolute', left: 24, right: 10, top: 48, bottom: 8 }} />}
              <Title size={24} style={{ position: 'absolute', left: 16, top: 12 }}>{p.label}</Title>
            </Pressable>
          ))}
        </View>
      )}
      <TextButton title={more ? 'Back to the main occasions' : 'More occasions'} onPress={() => setMore(!more)} style={{ alignSelf: 'center', marginTop: 8 }} />
    </ScrollView>
  );
}
