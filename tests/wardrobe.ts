import { typeInfo, type ColorId, type TypeId } from '../src/data/catalog';
import type { Item } from '../src/data/model';

export const make = (id: string, type: TypeId, color: ColorId, over: Partial<Item> = {}): Item => ({
  id, type, color, fabric: null, photo: `${id}.jpg`, cutout: `${id}-cut.webp`, useOriginal: false, status: 'ready', checked: true, occasions: [...typeInfo(type).occasions],
  typeGuesses: [], unsure: false, colorGuesses: [], worn: [], addedAt: 0, ...over,
});

/** A mixed Indian and Western wardrobe, like the one in the design. */
export const sample: Item[] = [
  make('blueShirt', 'shirt', 'blue', { fabric: 'Satin', occasions: ['Office', 'Dinner'] }), make('whiteTee', 'tshirt', 'white'), make('flowerTop', 'top', 'multi', { occasions: ['Everyday', 'Dinner'] }),
  make('yellowKnit', 'sweater', 'yellow'), make('greyKurta', 'kurta', 'green', { fabric: 'Cotton' }), make('pinkKurta', 'kurta', 'pink', { fabric: 'Silk' }),
  make('goldBlouse', 'sareeBlouse', 'gold', { fabric: 'Brocade' }), make('blackTrousers', 'trousers', 'black'), make('jeans', 'jeans', 'blue', { fabric: 'Denim' }), make('whiteLeggings', 'leggings', 'white'),
  make('goldSkirt', 'skirt', 'gold', { fabric: 'Satin', occasions: ['Office', 'Party'], worn: ['2026-11-16'] }), make('wineSkirt', 'skirt', 'maroon', { occasions: ['Office', 'Dinner'] }),
  make('leafDress', 'dress', 'teal'), make('redDress', 'dress', 'red', { fabric: 'Satin', occasions: ['Party', 'Dinner'] }), make('yellowDress', 'dress', 'yellow', { occasions: ['Party', 'Everyday'] }),
  make('magentaSaree', 'saree', 'pink', { fabric: 'Silk' }), make('tealSaree', 'saree', 'teal', { fabric: 'Silk' }), make('redSaree', 'saree', 'red', { fabric: 'Silk' }),
  make('greenPumps', 'heels', 'green', { occasions: ['Office', 'Dinner'] }), make('silverHeels', 'heels', 'silver', { fabric: 'Metallic' }), make('tanSandals', 'sandals', 'brown', { occasions: ['Everyday', 'Festival'] }), make('trainers', 'trainers', 'white'),
  make('goldBangles', 'bangles', 'gold', { fabric: 'Gold' }), make('lilacBangles', 'bangles', 'purple', { fabric: 'Beads' }), make('peacock', 'earrings', 'teal', { fabric: 'Stones' }), make('goldEarrings', 'earrings', 'gold', { fabric: 'Gold' }), make('silverEarrings', 'earrings', 'silver', { fabric: 'Silver' }),
  make('quiltedBag', 'bag', 'brown', { occasions: ['Office', 'Dinner', 'Everyday'] }), make('blackBag', 'bag', 'black', { occasions: ['Party', 'Dinner'] }),
];
