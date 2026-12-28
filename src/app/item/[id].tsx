import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemImage } from '../../components/ItemImage';
import { font, row, sheet, soft, white } from '../../components/theme';
import { Button, Label, Pill, RoundButton, Title, Txt } from '../../components/ui';
import { colors } from '../../data/catalog';
import { itemName, lastWorn, today } from '../../data/model';
import { updateItem, useItem, useStore } from '../../data/store';
import { goesWith } from '../../outfits/engine';

const join = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

export default function ItemDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const item = useItem(id);
  const all = useStore((s) => s.items);
  if (!item) return null;
  const partners = goesWith(item, all);
  const wornToday = item.worn.at(-1) === today();
  const about = [item.fabric !== 'Other' && item.fabric, item.occasions.length && `for ${join(item.occasions.map((o) => o.toLowerCase()))}`].filter(Boolean).join(', ');
  return (
    <View style={{ flex: 1, backgroundColor: colors[item.color].tint }}>
      <View style={{ flex: 1, paddingTop: top + 66, paddingHorizontal: 22, paddingBottom: 24 }}>
        <ItemImage item={item} style={{ flex: 1 }} />
      </View>
      <RoundButton icon="back" label="Back to wardrobe" onPress={() => router.back()} style={{ position: 'absolute', left: 18, top: top + 12 }} />
      <Pill title="Edit" onPress={() => router.push({ pathname: '/check', params: { id: item.id } })} style={{ position: 'absolute', right: 18, top: top + 12, backgroundColor: white }} />
      <ScrollView style={[sheet, { flexGrow: 0, maxHeight: '62%' }]} contentContainerStyle={{ padding: 24, paddingBottom: bottom + 20, gap: 14 }}>
        <View>
          <Title size={32}>{itemName(item)}</Title>
          {!!about && <Txt style={{ color: soft, marginTop: 6 }}>{about[0].toUpperCase() + about.slice(1)}</Txt>}
        </View>
        <View style={[row, { justifyContent: 'space-between' }]}>
          <View>
            <Txt style={{ fontFamily: font.bold }}>{lastWorn(item.worn)}</Txt>
            {item.worn.length > 1 && <Txt style={{ color: soft, fontSize: 14 }}>{item.worn.length} times in all</Txt>}
          </View>
          <Pill title={wornToday ? 'Undo' : 'I wore this'} onPress={() => updateItem(item.id, { worn: wornToday ? item.worn.slice(0, -1) : [...item.worn, today()] })} />
        </View>
        {!!partners.length && (
          <View style={{ gap: 10 }}>
            <Label>Goes well with</Label>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {partners.map((i) => (
                <Pressable key={i.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/item/[id]', params: { id: i.id } })} style={{ flex: 1, maxWidth: '32%', borderRadius: 22, backgroundColor: colors[i.color].tint, padding: 8 }}>
                  <ItemImage item={i} style={{ width: '100%', height: 76 }} />
                  <Txt numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 6 }}>{itemName(i)}</Txt>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        <Button title="Find me an outfit" onPress={() => router.dismissTo('/outfits')} />
      </ScrollView>
    </View>
  );
}
