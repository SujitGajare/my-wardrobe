import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemImage } from '../../components/ItemImage';
import { font, hot, ink, row, soft, white } from '../../components/theme';
import { Button, Chip, ChipRow, Pill, Title, Txt } from '../../components/ui';
import { categories, colorIds, colors, occasions, typeInfo, type ColorId } from '../../data/catalog';
import { itemName, type Item } from '../../data/model';
import { useStore } from '../../data/store';

const heights = { Tops: 164, Bottoms: 170, Dresses: 190, Sarees: 178, Layers: 164, Shoes: 132, Jewellery: 128, Bags: 144, Extras: 128 };
const cardHeight = (i: Item) => heights[typeInfo(i.type).category] + 48;

function Card({ item }: { item: Item }) {
  const working = item.status === 'working';
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(item.checked ? { pathname: '/item/[id]', params: { id: item.id } } : '/check')}
      style={({ pressed }) => ({ borderRadius: 26, backgroundColor: working ? '#f3eef2' : colors[item.color].tint, padding: 10, paddingTop: 12, opacity: pressed ? 0.8 : 1 })}>
      {working ? <View style={{ height: 140, justifyContent: 'center' }}><ActivityIndicator color={ink} /></View> : <ItemImage item={item} style={{ width: '100%', height: heights[typeInfo(item.type).category] }} />}
      <Txt numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 14, lineHeight: 19, textAlign: 'center', marginTop: 7 }}>{working ? 'Cutting out' : item.checked ? itemName(item) : 'Check the labels'}</Txt>
    </Pressable>
  );
}

export default function Wardrobe() {
  const { top } = useSafeAreaInsets();
  const items = useStore((s) => s.items);
  const [category, setCategory] = useState('All');
  const [color, setColor] = useState<ColorId | null>(null);
  const [occasion, setOccasion] = useState<string | null>(null);
  const [filters, setFilters] = useState(false);

  const owned = categories.filter((c) => items.some((i) => typeInfo(i.type).category === c));
  // A category can empty out while it is selected, for example after removing its last item.
  const shownCategory = owned.includes(category as any) ? category : 'All';
  const list = items.filter((i) => (shownCategory === 'All' || typeInfo(i.type).category === shownCategory) && (!color || i.color === color) && (!occasion || i.occasions.includes(occasion)));
  const columns: Item[][] = [[], []];
  const used = [0, 0];
  for (const i of list) {
    const c = used[0] <= used[1] ? 0 : 1;
    columns[c].push(i);
    used[c] += cardHeight(i);
  }
  const unchecked = items.filter((i) => !i.checked).length;
  const active = (color ? 1 : 0) + (occasion ? 1 : 0);

  return (
    <View style={{ flex: 1, paddingTop: top }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10, gap: 12 }}>
        <View style={[row, { justifyContent: 'space-between' }]}>
          <View>
            <Title size={40}>Wardrobe</Title>
            <Txt style={{ fontSize: 15, color: soft }}>{list.length === 1 ? '1 piece' : `${list.length} pieces`}</Txt>
          </View>
          <Pill title="Add" onPress={() => router.push('/add')} style={{ backgroundColor: hot, minHeight: 48, borderRadius: 24, paddingHorizontal: 24 }} textStyle={{ color: white, fontSize: 16 }} />
        </View>
        {!!items.length && (
          <ChipRow inset={20}>
            <Chip title={active ? `Filter (${active})` : 'Filter'} on={filters || !!active} onPress={() => setFilters(!filters)} />
            {['All', ...owned].map((c) => <Chip key={c} title={c} on={shownCategory === c} onPress={() => setCategory(c)} />)}
          </ChipRow>
        )}
        {filters && (
          <>
            <ChipRow inset={20}>{colorIds.filter((c) => items.some((i) => i.color === c)).map((c) => (
              <Pressable key={c} accessibilityRole="button" accessibilityState={{ selected: color === c }} onPress={() => setColor(color === c ? null : c)} style={[row, { gap: 8, minHeight: 44, borderRadius: 22, paddingHorizontal: 14, backgroundColor: color === c ? ink : '#f3eef2' }]}>
                <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: colors[c].hex, borderWidth: 1, borderColor: 'rgba(31,18,32,0.15)' }} />
                <Txt style={{ fontFamily: font.bold, fontSize: 15, color: color === c ? white : ink }}>{colors[c].label}</Txt>
              </Pressable>
            ))}</ChipRow>
            <ChipRow inset={20}>{occasions.map((o) => <Chip key={o} title={o} on={occasion === o} onPress={() => setOccasion(occasion === o ? null : o)} />)}</ChipRow>
          </>
        )}
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 }}>
        {!!unchecked && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/check')} style={{ backgroundColor: '#ffd97a', borderRadius: 22, padding: 16, marginBottom: 10 }}>
            <Txt style={{ fontFamily: font.bold }}>{unchecked === 1 ? '1 new item to check' : `${unchecked} new items to check`}</Txt>
          </Pressable>
        )}
        {items.length ? (
          list.length ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>{columns.map((c, n) => <View key={n} style={{ flex: 1, gap: 10 }}>{c.map((i) => <Card key={i.id} item={i} />)}</View>)}</View>
          ) : (
            <Txt style={{ textAlign: 'center', marginTop: 60, color: soft }}>Nothing matches these filters.</Txt>
          )
        ) : (
          <View style={{ flex: 1, justifyContent: 'center', gap: 14, paddingHorizontal: 16, paddingBottom: 60 }}>
            <Title size={34}>Start with ten favourites</Title>
            <Txt style={{ marginBottom: 6 }}>Lay each piece flat in good light and take a photo. The app cuts it out and names it for you.</Txt>
            <Button title="Add my clothes" onPress={() => router.push('/add')} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
