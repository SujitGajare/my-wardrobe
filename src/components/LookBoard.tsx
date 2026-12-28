import { View } from 'react-native';
import { typeInfo } from '../data/catalog';
import { itemName, type Item } from '../data/model';
import { ItemImage } from './ItemImage';

type Box = [x: number, y: number, w: number, h: number, z: number];

/** Where each piece goes on a 300 x 400 board, so a look reads from head to toe. */
function place(items: Item[]): { item: Item; box: Box }[] {
  const has = (t: string) => items.some((i) => i.type === t);
  const legs = items.some((i) => ['trousers', 'jeans', 'leggings', 'shorts'].includes(i.type));
  const jewellery: Box[] = [[10, 22, 66, 66, 5], [226, 22, 66, 66, 5], [230, 100, 60, 60, 5], [12, 100, 52, 52, 5]];
  let j = 0;
  return items.map((item) => {
    const box = ((): Box => {
      if (item.type === 'saree') return has('sareeBlouse') ? [62, 118, 176, 206, 2] : [50, 60, 200, 250, 2];
      if (item.type === 'dress') return [48, 14, 204, 300, 2];
      if (item.type === 'kurta') return [58, 10, 184, 214, 3];
      if (item.type === 'dupatta' || item.type === 'scarf') return [224, 176, 70, 104, 4];
      switch (typeInfo(item.type).category) {
        case 'Tops': return has('saree') ? [84, 8, 132, 118, 3] : [68, 10, 164, 172, 3];
        case 'Bottoms': return legs ? [80, 158, 140, 206, 2] : [50, 160, 200, 174, 2];
        case 'Layers': return [214, 90, 82, 120, 1];
        case 'Shoes': return [204, 308, 84, 80, 5];
        case 'Bags': return [10, 292, 92, 96, 5];
        default: return jewellery[Math.min(j++, 3)];
      }
    })();
    return { item, box };
  });
}

export function LookBoard({ items, width, tint }: { items: Item[]; width: number; tint: string }) {
  const k = width / 300;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={items.map(itemName).join(', ')} style={{ width, height: 400 * k, borderRadius: Math.max(22, 34 * k), backgroundColor: tint, overflow: 'hidden' }}>
      {place(items).map(({ item, box: [x, y, w, h, z] }) => (
        <ItemImage key={item.id} item={item} style={{ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k, zIndex: z }} />
      ))}
    </View>
  );
}
