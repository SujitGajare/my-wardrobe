import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showsPhoto } from '../components/ItemImage';
import { font, ink, soft, white } from '../components/theme';
import { Button, Chip, ChipRow, Label, NoticeSheet, Pill, RoundButton, Sheet, Swatch, TextButton, Title, Txt, type Notice } from '../components/ui';
import { categories, colorIds, colors, occasions, typeIds, typeInfo, type ColorId, type TypeId } from '../data/catalog';
import { itemName, type Item } from '../data/model';
import { photoUri } from '../data/photos';
import { getState, removeItem, updateItem, useItem } from '../data/store';

const uniq = <T,>(list: T[]) => [...new Set(list)];

/** Checks new items one after another, or edits a single one when opened with an id. */
export default function Check() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Oldest first, in the order she took the photos. Fixed when the screen opens.
  const [queue] = useState(() => (id ? [id] : getState().items.filter((i) => !i.checked).map((i) => i.id).reverse()));
  const [at, setAt] = useState(0);
  const item = useItem(queue[at]);
  const gone = !item;
  const done = () => (id ? router.back() : router.dismissTo('/wardrobe'));
  const next = () => (at + 1 < queue.length ? setAt(at + 1) : done());
  useEffect(() => {
    if (!gone) return;
    if (id) router.dismissTo('/wardrobe'); // its details screen is empty now too
    else next();
  }, [gone]);
  if (!item) return null;
  if (item.status === 'working')
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <ActivityIndicator color={ink} size="large" />
        <Txt style={{ fontFamily: font.bold }}>Cutting out this item</Txt>
      </View>
    );
  return <Form key={item.id} item={item} editing={!!id} place={id ? null : `${at + 1} of ${queue.length}`} last={at + 1 >= queue.length} onNext={next} onBack={() => (at > 0 ? setAt(at - 1) : router.canGoBack() ? router.back() : done())} />;
}

function Form({ item, editing, place, last, onNext, onBack }: { item: Item; editing: boolean; place: string | null; last: boolean; onNext: () => void; onBack: () => void }) {
  const { top, bottom } = useSafeAreaInsets();
  const [more, setMore] = useState<'type' | 'color' | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  // The choices stay in place while she taps; one picked from the full list joins the front.
  const [typeChoices, setTypeChoices] = useState(() => uniq<TypeId>([item.type, ...item.typeGuesses]).slice(0, 3));
  const [colorChoices, setColorChoices] = useState(() => uniq<ColorId>([item.color, ...item.colorGuesses, 'black', 'white', 'blue', 'red', 'green']).slice(0, 5));
  const [occasionChoices] = useState(() => [...occasions].sort((a, b) => Number(item.occasions.includes(b)) - Number(item.occasions.includes(a))));
  const info = typeInfo(item.type);
  const change = (c: Partial<Item>) => updateItem(item.id, c);
  const original = showsPhoto(item);

  const pickType = (type: TypeId) => {
    if (type !== item.type) change({ type, unsure: false, occasions: [...typeInfo(type).occasions], fabric: item.fabric && typeInfo(type).fabrics.includes(item.fabric) ? item.fabric : null });
    else if (item.unsure) change({ unsure: false });
    if (!typeChoices.includes(type)) setTypeChoices([type, ...typeChoices].slice(0, 3));
    setMore(null);
  };
  const pickColor = (color: ColorId) => {
    change({ color });
    if (!colorChoices.includes(color)) setColorChoices([color, ...colorChoices].slice(0, 5));
    setMore(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: white }}>
      <View style={{ height: 290 + top, backgroundColor: colors[item.color].tint, borderBottomLeftRadius: 34, borderBottomRightRadius: 34, overflow: 'hidden' }}>
        <Image source={{ uri: photoUri(original ? item.photo : item.cutout!) }} contentFit={original ? 'cover' : 'contain'} accessibilityLabel={itemName(item)}
          style={original ? { position: 'absolute', inset: 0 } : { position: 'absolute', left: 60, right: 60, top: top + 20, bottom: 18 }} />
        <RoundButton icon="back" label="Back" onPress={onBack} style={{ position: 'absolute', left: 18, top: top + 12 }} />
        {place && <Txt style={{ position: 'absolute', right: 18, top: top + 12, backgroundColor: white, borderRadius: 22, overflow: 'hidden', paddingHorizontal: 16, paddingVertical: 11, fontFamily: font.bold, fontSize: 15 }}>{place}</Txt>}
        {item.cutout && <Pill title={original ? 'Use cut-out' : 'Use original'} onPress={() => change({ useOriginal: !item.useOriginal })} style={{ position: 'absolute', right: 18, bottom: 16, backgroundColor: white }} />}
      </View>
      <ScrollView contentContainerStyle={{ gap: 16, paddingHorizontal: 24, paddingTop: 18, paddingBottom: 16 }}>
        <Title size={30}>{itemName(item)}</Title>
        {!item.cutout && <Txt style={{ color: soft, fontSize: 15, marginTop: -8 }}>The item could not be cut out, so the photo is used as it is. A plain background helps.</Txt>}
        <View style={{ gap: 8 }}>
          <Label>Type</Label>
          {item.unsure && item.typeGuesses[1] && (
            <Txt style={{ backgroundColor: '#ffe9ad', borderRadius: 16, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, lineHeight: 21 }}>
              Not sure here. {typeInfo(item.typeGuesses[0]).label} or {typeInfo(item.typeGuesses[1]).label.toLowerCase()}? Tap the right one.
            </Txt>
          )}
          <ChipRow>
            {typeChoices.map((t) => <Chip key={t} title={typeInfo(t).label} on={item.type === t} onPress={() => pickType(t)} />)}
            <Chip title="All types" on={false} onPress={() => setMore('type')} />
          </ChipRow>
        </View>
        <View style={{ gap: 8 }}>
          <Label>Colour</Label>
          <ChipRow>
            {colorChoices.map((c) => <Swatch key={c} color={colors[c].hex} many={c === 'multi'} label={colors[c].label} on={item.color === c} onPress={() => pickColor(c)} />)}
            <Chip title="All colours" on={false} onPress={() => setMore('color')} />
          </ChipRow>
        </View>
        <View style={{ gap: 8 }}>
          <Label>{info.fabricTitle}</Label>
          <ChipRow>{info.fabrics.map((f) => <Chip key={f} title={f} on={item.fabric === f} onPress={() => change({ fabric: item.fabric === f ? null : f })} />)}</ChipRow>
        </View>
        <View style={{ gap: 8 }}>
          <Label>Good for</Label>
          <ChipRow>{occasionChoices.map((o) => <Chip key={o} title={o} on={item.occasions.includes(o)} onPress={() => change({ occasions: item.occasions.includes(o) ? item.occasions.filter((x) => x !== o) : [...item.occasions, o] })} />)}</ChipRow>
        </View>
        <TextButton title="Remove this item" color="#b4112f"
          onPress={() => setNotice({ title: 'Remove this item?', text: 'Its photo and any saved looks with it are deleted. You can photograph it again later.', action: { title: 'Remove it', danger: true, run: () => removeItem(item.id) } })} />
      </ScrollView>
      <View style={{ paddingHorizontal: 24, paddingBottom: bottom + 16, paddingTop: 6 }}>
        <Button title={editing ? 'Save' : last ? 'Done, open my wardrobe' : 'Looks right, next'} onPress={() => { change({ checked: true, unsure: false }); onNext(); }} />
      </View>
      <Sheet open={more === 'type'} onClose={() => setMore(null)}>
        <Title size={28}>What is it?</Title>
        <ScrollView contentContainerStyle={{ gap: 14, paddingTop: 14 }}>
          {categories.map((c) => (
            <View key={c} style={{ gap: 8 }}>
              <Label>{c}</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {typeIds.filter((t) => typeInfo(t).category === c).map((t) => <Chip key={t} title={typeInfo(t).label} on={item.type === t} onPress={() => pickType(t)} />)}
              </View>
            </View>
          ))}
        </ScrollView>
      </Sheet>
      <Sheet open={more === 'color'} onClose={() => setMore(null)}>
        <Title size={28}>Main colour</Title>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingTop: 14, rowGap: 14 }}>
          {colorIds.map((c) => (
            <Pressable key={c} accessible={false} onPress={() => pickColor(c)} style={{ width: '25%', alignItems: 'center', gap: 4 }}>
              <Swatch size={50} color={colors[c].hex} many={c === 'multi'} label={colors[c].label} on={item.color === c} onPress={() => pickColor(c)} />
              <Txt style={{ fontSize: 13, lineHeight: 17, textAlign: 'center' }}>{colors[c].label}</Txt>
            </Pressable>
          ))}
        </View>
      </Sheet>
      <NoticeSheet notice={notice} onClose={() => setNotice(null)} />
    </View>
  );
}
