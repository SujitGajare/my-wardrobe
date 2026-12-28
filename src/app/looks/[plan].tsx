import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { LookBoard } from '../../components/LookBoard';
import { font, hot, ink, row, soft } from '../../components/theme';
import { Button, Pill, RoundButton, TextButton, Title, Txt } from '../../components/ui';
import { today } from '../../data/model';
import { getState, removeLook, sameItems, saveLook, useStore, wear } from '../../data/store';
import { suggest } from '../../outfits/engine';
import { planById } from '../../outfits/occasions';

const tints = ['#bfe0c4', '#f5bccb', '#ffdf8a', '#bcd3f5'];

/** The heart of the app: up to three finished outfits for one occasion, best first. */
export default function Looks() {
  const plan = planById(useLocalSearchParams<{ plan: string }>().plan);
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const profile = useStore((s) => s.profile);
  const saved = useStore((s) => s.looks);
  // Chosen once when the screen opens, so the looks do not change under her finger when she wears or saves one.
  const [looks] = useState(() => {
    const s = getState();
    return suggest(s.items, plan, s.profile, today(), s.taste);
  });
  const [at, setAt] = useState(0);
  const [worn, setWorn] = useState<string | null>(null);
  const scroller = useRef<ScrollViewInstance>(null);

  const card = Math.min(width - 90, (height - top - bottom - 400) * 0.75, 420);
  const step = card + 12;
  const look = looks[at];
  const ids = look?.items.map((i) => i.id) ?? [];
  const kept = saved.find((l) => sameItems(l.items, ids));
  const choose = () => {
    if (worn) wear(looks.find((l) => l.key === worn)!.items.map((i) => i.id), false);
    const next = worn === look.key ? null : look.key;
    if (next) wear(ids, true);
    setWorn(next);
  };

  return (
    <View style={{ flex: 1, paddingTop: top + 12, paddingBottom: bottom + 10 }}>
      <View style={[row, { justifyContent: 'space-between', paddingHorizontal: 20 }]}>
        <RoundButton icon="back" label="Back to occasions" onPress={() => router.back()} style={{ backgroundColor: '#f3eef2' }} />
        <Title size={30}>{plan.label}</Title>
        <Avatar size={46} photo={profile.photo} tone={profile.tone} />
      </View>
      {look ? (
        <>
          <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={step} disableIntervalMomentum scrollEventThrottle={32}
            onScroll={(e) => setAt(Math.max(0, Math.min(looks.length - 1, Math.round(e.nativeEvent.contentOffset.x / step))))}
            style={{ flexGrow: 0, marginTop: 14 }} contentContainerStyle={{ paddingHorizontal: (width - card) / 2, gap: 12 }}>
            {looks.map((l, n) => <LookBoard key={l.key} items={l.items} width={card} tint={n ? tints[(n + plan.label.length) % tints.length] : plan.tint} />)}
          </ScrollView>
          {looks.length > 1 && (
            <View style={[row, { justifyContent: 'center' }]}>
              {looks.map((l, n) => (
                <Pressable key={l.key} accessibilityRole="button" accessibilityLabel={`Look ${n + 1} of ${looks.length}`} accessibilityState={{ selected: at === n }} onPress={() => scroller.current?.scrollTo({ x: n * step, animated: true })} style={{ padding: 10 }}>
                  <View style={{ width: at === n ? 26 : 8, height: 8, borderRadius: 4, backgroundColor: at === n ? ink : '#cdc0ca' }} />
                </Pressable>
              ))}
            </View>
          )}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: looks.length > 1 ? 0 : 14, gap: 6 }}>
            <View style={[row, { gap: 10 }]}>
              <Title size={28} style={{ flex: 1 }}>{look.name}</Title>
              <Pill title={kept ? 'Saved' : 'Save'} onPress={() => (kept ? removeLook(kept.id) : saveLook(ids, look.name, plan.id))} />
            </View>
            {at === 0 && looks.length > 1 && !look.simple && !look.missing && <Txt style={{ alignSelf: 'flex-start', marginBottom: 2, backgroundColor: '#ffd97a', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 4, fontFamily: font.bold, fontSize: 13, lineHeight: 18 }}>Best for you</Txt>}
            {look.missing && <Txt style={{ fontSize: 15, lineHeight: 21, fontFamily: font.bold }}>Still needs {look.missing}. Add {look.missing === 'shoes' ? 'them' : 'it'} if you own {look.missing === 'shoes' ? 'a pair' : 'one'}.</Txt>}
            {look.reasons.slice(0, look.missing ? 1 : 2).map((r, n) => <Txt key={r} style={{ fontSize: 15, lineHeight: 21, color: n ? soft : ink }}>{r}</Txt>)}
          </ScrollView>
          <View style={{ paddingHorizontal: 24, paddingTop: 8 }}>
            <Button title={worn === look.key ? 'Chosen. Have a lovely time' : 'Wear this'} color={worn === look.key ? hot : ink} onPress={choose} />
            <TextButton title="None of these? Make my own" onPress={() => router.push({ pathname: '/mix', params: { plan: plan.id, from: ids.join(',') } })} style={{ alignSelf: 'center' }} />
          </View>
        </>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', gap: 14, paddingHorizontal: 32 }}>
          <Title size={34}>Nothing full for this yet</Title>
          <Txt style={{ marginBottom: 6 }}>Add a dress, or a top and something to wear with it, and shoes that suit {plan.label}.</Txt>
          <Button title="Add my clothes" onPress={() => router.push('/add')} />
        </View>
      )}
    </View>
  );
}
