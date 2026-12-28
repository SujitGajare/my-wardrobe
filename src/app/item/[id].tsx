import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemImage } from '../../components/ItemImage';
import { font, row, sheet, soft, white } from '../../components/theme';
import { Button, Pill, RoundButton, Title, Txt } from '../../components/ui';
import { colors } from '../../data/catalog';
import { itemName, lastWorn, today } from '../../data/model';
import { updateItem, useItem } from '../../data/store';

const join = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

export default function ItemDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const item = useItem(id);
  if (!item) return null;
  const wornToday = item.worn.at(-1) === today();
  const about = [item.fabric !== 'Other' && item.fabric, item.occasions.length && `for ${join(item.occasions.map((o) => o.toLowerCase()))}`].filter(Boolean).join(', ');
  return (
    <View style={{ flex: 1, backgroundColor: colors[item.color].tint }}>
      <View style={{ flex: 1, paddingTop: top + 66, paddingHorizontal: 22, paddingBottom: 24 }}>
        <ItemImage item={item} style={{ flex: 1 }} />
      </View>
      <RoundButton icon="back" label="Back to wardrobe" onPress={() => router.back()} style={{ position: 'absolute', left: 18, top: top + 12 }} />
      <Pill title="Edit" onPress={() => router.push({ pathname: '/check', params: { id: item.id } })} style={{ position: 'absolute', right: 18, top: top + 12, backgroundColor: white }} />
      <ScrollView style={[sheet, { flexGrow: 0, maxHeight: '55%' }]} contentContainerStyle={{ padding: 24, paddingBottom: bottom + 20, gap: 14 }}>
        <View>
          <Title size={32}>{itemName(item)}</Title>
          {!!about && <Txt style={{ color: soft, marginTop: 6 }}>{about[0].toUpperCase() + about.slice(1)}</Txt>}
        </View>
        <View style={[row, { justifyContent: 'space-between' }]}>
          <View>
            <Txt style={{ fontFamily: font.bold }}>{lastWorn(item.worn)}</Txt>
            {item.worn.length > 1 && <Txt style={{ color: soft, fontSize: 14 }}>{item.worn.length} times in all</Txt>}
          </View>
          {wornToday && <Pill title="Undo" onPress={() => updateItem(item.id, { worn: item.worn.slice(0, -1) })} />}
        </View>
        {!wornToday && <Button title="I wore this today" onPress={() => updateItem(item.id, { worn: [...item.worn, today()] })} />}
      </ScrollView>
    </View>
  );
}
