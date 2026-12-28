export type Category = 'Tops' | 'Bottoms' | 'Dresses' | 'Sarees' | 'Layers' | 'Shoes' | 'Jewellery' | 'Bags' | 'Extras';
export const categories: Category[] = ['Tops', 'Bottoms', 'Dresses', 'Sarees', 'Layers', 'Shoes', 'Jewellery', 'Bags', 'Extras'];

const cloth = ['Cotton', 'Silk', 'Satin', 'Linen', 'Chiffon', 'Georgette', 'Wool', 'Knit', 'Velvet', 'Lace', 'Other'];
const ethnic = ['Cotton', 'Silk', 'Chiffon', 'Georgette', 'Organza', 'Brocade', 'Velvet', 'Net', 'Linen', 'Other'];
const legs = ['Denim', 'Cotton', 'Linen', 'Wool', 'Satin', 'Leather', 'Stretch', 'Other'];
const feet = ['Leather', 'Suede', 'Fabric', 'Satin', 'Metallic', 'Rubber', 'Other'];
const metal = ['Gold', 'Silver', 'Rose gold', 'Pearl', 'Stones', 'Beads', 'Oxidised', 'Other'];

export type TypeInfo = { label: string; category: Category; fabrics: string[]; fabricTitle: string; occasions: Occasion[] };
const t = (label: string, category: Category, fabrics: string[], occasions: Occasion[], fabricTitle = 'Fabric'): TypeInfo => ({ label, category, fabrics, occasions, fabricTitle });

export const occasions = ['Everyday', 'Office', 'Dinner', 'Party', 'Wedding', 'Festival', 'Sport'] as const;
export type Occasion = (typeof occasions)[number];

/** Every kind of item the app knows. Ids are saved with her items, so never rename one. */
export const types = {
  tshirt: t('T-shirt', 'Tops', cloth, ['Everyday']),
  top: t('Top', 'Tops', cloth, ['Everyday']),
  shirt: t('Shirt', 'Tops', cloth, ['Office', 'Everyday']),
  sweater: t('Sweater', 'Tops', ['Wool', 'Cotton', 'Knit', 'Cashmere', 'Other'], ['Everyday']),
  kurta: t('Kurta', 'Tops', ethnic, ['Everyday', 'Festival']),
  sareeBlouse: t('Saree blouse', 'Tops', ethnic, ['Wedding', 'Festival']),
  trousers: t('Trousers', 'Bottoms', legs, ['Office', 'Everyday']),
  jeans: t('Jeans', 'Bottoms', legs, ['Everyday']),
  leggings: t('Leggings', 'Bottoms', legs, ['Everyday']),
  skirt: t('Skirt', 'Bottoms', cloth, ['Everyday', 'Dinner']),
  shorts: t('Shorts', 'Bottoms', legs, ['Everyday']),
  lehenga: t('Lehenga', 'Bottoms', ethnic, ['Wedding', 'Festival']),
  dress: t('Dress', 'Dresses', cloth, ['Dinner', 'Party']),
  saree: t('Saree', 'Sarees', ethnic, ['Wedding', 'Festival']),
  jacket: t('Jacket', 'Layers', ['Denim', 'Leather', 'Cotton', 'Wool', 'Other'], ['Everyday']),
  coat: t('Coat', 'Layers', ['Wool', 'Cotton', 'Down', 'Other'], ['Everyday', 'Office']),
  scarf: t('Scarf', 'Layers', cloth, ['Everyday']),
  dupatta: t('Dupatta', 'Layers', ethnic, ['Festival', 'Wedding']),
  heels: t('Heels', 'Shoes', feet, ['Dinner', 'Party', 'Wedding'], 'Material'),
  sandals: t('Sandals', 'Shoes', feet, ['Everyday'], 'Material'),
  flats: t('Flats', 'Shoes', feet, ['Everyday', 'Office'], 'Material'),
  trainers: t('Trainers', 'Shoes', feet, ['Everyday', 'Sport'], 'Material'),
  boots: t('Boots', 'Shoes', feet, ['Everyday'], 'Material'),
  bangles: t('Bangles', 'Jewellery', metal, ['Festival', 'Wedding'], 'Metal or stone'),
  necklace: t('Necklace', 'Jewellery', metal, ['Dinner', 'Party', 'Wedding'], 'Metal or stone'),
  earrings: t('Earrings', 'Jewellery', metal, ['Everyday', 'Party', 'Wedding'], 'Metal or stone'),
  ring: t('Ring', 'Jewellery', metal, ['Everyday', 'Party'], 'Metal or stone'),
  nosePin: t('Nose pin', 'Jewellery', metal, ['Everyday', 'Festival', 'Wedding'], 'Metal or stone'),
  bag: t('Bag', 'Bags', ['Leather', 'Fabric', 'Straw', 'Beaded', 'Metallic', 'Other'], ['Everyday'], 'Material'),
  belt: t('Belt', 'Extras', ['Leather', 'Fabric', 'Metal', 'Other'], ['Everyday'], 'Material'),
  watch: t('Watch', 'Extras', ['Metal', 'Leather', 'Rubber', 'Other'], ['Everyday', 'Office'], 'Strap'),
  sunglasses: t('Sunglasses', 'Extras', ['Plastic', 'Metal', 'Other'], ['Everyday'], 'Frame'),
  hat: t('Hat', 'Extras', ['Wool', 'Cotton', 'Straw', 'Other'], ['Everyday']),
} satisfies Record<string, TypeInfo>;
export type TypeId = keyof typeof types;
export const typeIds = Object.keys(types) as TypeId[];
export const typeInfo = (id: TypeId): TypeInfo => types[id];

/** hex: the swatch she taps. tint: the pale card behind an item of that colour. */
export const colors = {
  black: { label: 'Black', hex: '#26222a', tint: '#dcdfe6' },
  grey: { label: 'Grey', hex: '#8b8b90', tint: '#e3e8f0' },
  white: { label: 'White', hex: '#f7f5f0', tint: '#dfe6f5' },
  silver: { label: 'Silver', hex: '#c3c5cc', tint: '#dfe3ee' },
  beige: { label: 'Beige', hex: '#d9bd98', tint: '#f6e6d2' },
  brown: { label: 'Brown', hex: '#6b4a2c', tint: '#f6d8c2' },
  gold: { label: 'Gold', hex: '#b98f1f', tint: '#ffe6a3' },
  yellow: { label: 'Yellow', hex: '#f0d232', tint: '#fff0ae' },
  orange: { label: 'Orange', hex: '#eb7a26', tint: '#ffdcc2' },
  red: { label: 'Red', hex: '#c1202f', tint: '#ffd0cf' },
  maroon: { label: 'Maroon', hex: '#6d1a2b', tint: '#f3cfd9' },
  pink: { label: 'Pink', hex: '#ec6fa6', tint: '#ffd1de' },
  purple: { label: 'Purple', hex: '#7a4298', tint: '#e9dcfa' },
  blue: { label: 'Blue', hex: '#2f5fc4', tint: '#cfdcff' },
  navy: { label: 'Navy', hex: '#1f2a52', tint: '#d3e2f7' },
  teal: { label: 'Teal', hex: '#148287', tint: '#c6eae4' },
  green: { label: 'Green', hex: '#2f7a4a', tint: '#d5ecd6' },
  multi: { label: 'Many colours', hex: '#ffffff', tint: '#ffe0e6' },
} as const;
export type ColorId = keyof typeof colors;
export const colorIds = Object.keys(colors) as ColorId[];

export const styles = ['Traditional', 'Bold', 'Minimal', 'Romantic', 'Sporty'] as const;
export const skinTones = ['#f6d9c3', '#e8bd98', '#d59d72', '#b97b50', '#8a5433', '#54311f'];
