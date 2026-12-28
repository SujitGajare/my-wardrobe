import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemImage } from '../components/ItemImage';
import { LookBoard } from '../components/LookBoard';
import { chip, font, hot, ink, row, sheet, white } from '../components/theme';
import { Button, Icon, Pill, RoundButton, Sheet, TextButton, Title, Txt } from '../components/ui';
import { colors, typeInfo, type TypeId } from '../data/catalog';
import { itemName, type Item } from '../data/model';
import { getState, sameItems, saveLook, useStore, wear } from '../data/store';
import { nameLook, shuffle, verdict } from '../outfits/engine';
import { planById } from '../outfits/occasions';

const shoes: TypeId[] = ['heels', 'sandals', 'flats', 'trainers', 'boots'];
const kinds = [
  { id: 'two', label: 'Two piece', rows: [['top', 'shirt', 'tshirt', 'sweater', 'kurta'], ['skirt', 'trousers', 'jeans', 'leggings', 'shorts'], shoes] },
  { id: 'dress', label: 'Dress', rows: [['dress'], shoes] },
  { id: 'saree', label: 'Saree', rows: [['sareeBlouse', 'top'], ['saree'], shoes] },
  { id: 'lehenga', label: 'Lehenga', rows: [['sareeBlouse', 'top'], ['lehenga'], shoes] },
] satisfies { id: string; label: string; rows: TypeId[][] }[];
const addOns: { label: string; types: TypeId[] }[] = [
  { label: 'Earrings', types: ['earrings'] },
  { label: 'Bangles', types: ['bangles', 'necklace', 'ring', 'nosePin', 'watch'] },
  { label: 'Bag', types: ['bag'] },
  { label: 'Layer', types: ['jacket', 'coat', 'scarf', 'dupatta'] },
];
type Slot = { items: Item[]; at: number; keep: boolean };

/** Starts from the look she came from, so she changes one thing instead of starting over. */
function build(kind: string, from: string[]): Slot[] {
  const { items } = getState();
  return kinds.find((k) => k.id === kind)!.rows.map((types) => {
    const list = items.filter((i) => i.status === 'ready' && (types as TypeId[]).includes(i.type));
    return { items: list, at: Math.max(0, list.findIndex((i) => from.includes(i.id))), keep: false };
  });
}

function SlotRow({ slot, height, onMove, onKeep }: { slot: Slot; height: number; onMove: (at: number) => void; onKeep: () => void }) {
  const { width } = useWindowDimensions();
  const step = width * 0.62;
  const ref = useRef<ScrollViewInstance>(null);
  const seen = useRef(-1); // where her finger or the last scroll left the row
  useEffect(() => {
    if (seen.current === slot.at) return;
    const first = seen.current < 0;
    seen.current = slot.at;
    const id = setTimeout(() => ref.current?.scrollTo({ x: slot.at * step, animated: !first }), first ? 30 : 0);
    return () => clearTimeout(id);
  }, [slot.at, step]);
  const settle = (x: number) => {
    const at = Math.max(0, Math.min(slot.items.length - 1, Math.round(x / step)));
    seen.current = at;
    if (at !== slot.at) onMove(at);
  };
  const go = (by: number) => {
    const at = slot.at + by;
    if (at >= 0 && at < slot.items.length) onMove(at);
  };
  const arrow = (by: number, off: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={by < 0 ? 'Previous' : 'Next'} disabled={off} onPress={() => go(by)}
      style={{ position: 'absolute', top: height / 2 - 22, [by < 0 ? 'left' : 'right']: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.88)', alignItems: 'center', justifyContent: 'center', opacity: off ? 0 : 1, transform: [{ scaleX: by < 0 ? 1 : -1 }] }}>
      <Icon name="back" size={18} />
    </Pressable>
  );
  return (
    <View style={{ height }}>
      <ScrollView ref={ref} horizontal scrollEnabled={!slot.keep} showsHorizontalScrollIndicator={false} snapToInterval={step} decelerationRate="fast" disableIntervalMomentum scrollEventThrottle={32}
        onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.x)} onScrollEndDrag={(e) => { if (!e.nativeEvent.velocity?.x) settle(e.nativeEvent.contentOffset.x); }} contentContainerStyle={{ paddingHorizontal: (width - step) / 2 }}>
        {slot.items.map((i, n) => (
          <Pressable key={i.id} accessibilityRole="button" accessibilityLabel={itemName(i)} accessibilityHint={n === slot.at ? 'Tap to keep it while you change the rest' : undefined} onPress={() => (n === slot.at ? onKeep() : onMove(n))} style={{ width: step, height, padding: 4, opacity: n === slot.at ? 1 : 0.45 }}>
            <ItemImage item={i} style={{ flex: 1 }} />
          </Pressable>
        ))}
      </ScrollView>
      {!slot.keep && arrow(-1, slot.at === 0)}
      {!slot.keep && arrow(1, slot.at >= slot.items.length - 1)}
      {slot.keep && <Txt style={{ position: 'absolute', bottom: 4, alignSelf: 'center', backgroundColor: ink, color: white, fontFamily: font.bold, fontSize: 13, lineHeight: 18, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14, overflow: 'hidden' }}>Keeping</Txt>}
    </View>
  );
}

export default function Mix() {
  const params = useLocalSearchParams<{ plan?: string; from?: string }>();
  const plan = planById(params.plan ?? 'everyday');
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const profile = useStore((s) => s.profile);
  const looks = useStore((s) => s.looks);
  const [from] = useState(() => (params.from ?? '').split(','));
  const [available] = useState(() => kinds.filter((k) => build(k.id, from).slice(0, -1).every((s) => s.items.length)));
  const [kind, setKind] = useState(() => {
    const main = getState().items.filter((i) => from.includes(i.id)).map((i) => i.type);
    const same = available.find((k) => ['dress', 'saree', 'lehenga'].includes(k.id) && main.includes(k.id as TypeId));
    return (same ?? available[0])?.id ?? 'two';
  });
  const [slots, setSlots] = useState(() => build(kind, from));
  const [extras, setExtras] = useState<(Item | null)[]>(() => addOns.map((a) => getState().items.find((i) => from.includes(i.id) && a.types.includes(i.type)) ?? null));
  const [full, setFull] = useState(false);
  const [worn, setWorn] = useState(false);

  const picked = slots.map((s) => s.items[s.at]).filter(Boolean);
  // The main piece goes first, because it names the look.
  const main = [...picked].sort((a, b) => Number(b.type === 'saree' || b.type === 'lehenga') - Number(a.type === 'saree' || a.type === 'lehenga'));
  const look = [...main, ...extras.filter((e): e is Item => !!e)];
  const ids = look.map((i) => i.id);
  const saved = looks.some((l) => sameItems(l.items, ids));
  const change = (n: number, c: Partial<Slot>) => { setWorn(false); setSlots((all) => all.map((s, i) => (i === n ? { ...s, ...c } : s))); };
  const pickKind = (id: string) => { setKind(id); setSlots(build(id, from)); };
  const mix = () => {
    const next = shuffle(slots, profile);
    setWorn(false);
    setSlots((all) => all.map((s, i) => ({ ...s, at: next[i] })));
  };
  const cycle = (n: number) => {
    const list = getState().items.filter((i) => i.status === 'ready' && addOns[n].types.includes(i.type));
    const at = extras[n] ? list.findIndex((i) => i.id === extras[n]!.id) : -1;
    setWorn(false);
    setExtras((e) => e.map((x, i) => (i === n ? list[at + 1] ?? null : x))); // after the last one comes "none"
  };

  const shown = slots.filter((s) => s.items.length).length;
  const room = height - top - bottom - 116 - 262;
  const weight = (n: number) => (n === slots.length - 1 ? 0.62 : 1);
  const total = slots.reduce((sum, s, n) => sum + (s.items.length ? weight(n) : 0), 0);
  const tint = picked[0] ? colors[main[0].color].tint : plan.tint;

  return (
    <View style={{ flex: 1, backgroundColor: tint, paddingTop: top + 12 }}>
      <View style={[row, { justifyContent: 'space-between', paddingHorizontal: 20 }]}>
        <RoundButton icon="back" label="Back to suggestions" onPress={() => router.back()} />
        <Title size={28}>Make my own</Title>
        <View style={{ width: 44 }} />
      </View>
      <View style={[row, { justifyContent: 'center', gap: 22, height: 48 }]}>
        {available.length > 1 && available.map((k) => (
          <Pressable key={k.id} accessibilityRole="button" accessibilityState={{ selected: k.id === kind }} onPress={() => pickKind(k.id)} style={{ height: 48, justifyContent: 'center' }}>
            <Txt style={{ fontFamily: font.bold, paddingBottom: 3, borderBottomWidth: 3, borderColor: k.id === kind ? ink : 'transparent' }}>{k.label}</Txt>
          </Pressable>
        ))}
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        {shown ? slots.map((s, n) => !!s.items.length && <SlotRow key={kind + n} slot={s} height={(room * weight(n)) / total} onMove={(at) => change(n, { at })} onKeep={() => change(n, { keep: !s.keep })} />) : <Txt style={{ textAlign: 'center' }}>Add some clothes first.</Txt>}
      </View>
      <View style={[sheet, { paddingHorizontal: 20, paddingTop: 16, paddingBottom: bottom + 14, gap: 12 }]}>
        <Title size={24} accessibilityLiveRegion="polite">{verdict(look, profile)}</Title>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {addOns.map((a, n) => (
            <Pressable key={a.label} accessibilityRole="button" accessibilityLabel={extras[n] ? `${itemName(extras[n]!)}, tap to change` : `Add ${a.label.toLowerCase()}`} onPress={() => cycle(n)} style={{ flex: 1, height: 72, borderRadius: 18, backgroundColor: extras[n] ? colors[extras[n]!.color].tint : chip, alignItems: 'center', justifyContent: 'center', padding: 6 }}>
              {extras[n] ? <ItemImage item={extras[n]!} style={{ width: '100%', height: '100%' }} /> : <Txt style={{ fontSize: 13, fontFamily: font.bold }}>{a.label}</Txt>}
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pill title="Shuffle" onPress={mix} style={{ flex: 1, minHeight: 56, borderRadius: 28 }} />
          <Button title="See the full look" disabled={!shown} onPress={() => setFull(true)} style={{ flex: 1.5, paddingHorizontal: 12 }} />
        </View>
      </View>
      <Sheet open={full} onClose={() => setFull(false)}>
        <View style={{ alignItems: 'center', gap: 14 }}>
          <LookBoard items={look} width={Math.min(width - 48, (height - 330) * 0.75)} tint={tint} />
          <Title size={26}>{look.length ? nameLook(look) : ''}</Title>
        </View>
        <Button title={worn ? 'Chosen. Have a lovely time' : 'Wear this'} color={worn ? hot : ink} onPress={() => { wear(ids, !worn); setWorn(!worn); }} style={{ marginTop: 14 }} />
        <View style={[row, { justifyContent: 'center', gap: 28 }]}>
          <TextButton title={saved ? 'Saved' : 'Save this look'} onPress={() => saveLook(ids, nameLook(look), params.plan ?? null)} />
          <TextButton title="Keep changing" onPress={() => setFull(false)} />
        </View>
      </Sheet>
    </View>
  );
}
