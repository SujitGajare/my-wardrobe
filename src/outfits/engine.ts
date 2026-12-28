import { colors, typeInfo, type ColorId, type TypeId } from '../data/catalog';
import { itemName, type Item, type Profile } from '../data/model';
import { flatters, isNeutral, pair } from './color';
import type { Plan } from './occasions';

export type Look = { key: string; items: Item[]; name: string; reasons: string[]; score: number; missing: string | null; /** Below what the occasion asks for: the best she owns, said honestly. */ simple: boolean };
export const nameLook = (items: Item[]) => nameOf(items);
export type Taste = Record<string, number>;

/** How dressy a kind of item is by itself: 0 lounging, 4 a wedding. */
const dressy: Record<TypeId, number> = {
  tshirt: 0.8, top: 1.7, shirt: 2, sweater: 1.2, kurta: 2.4, sareeBlouse: 3.5, trousers: 2, jeans: 1.1, leggings: 0.8, skirt: 2.2, shorts: 0.5, lehenga: 3.9, dress: 2.7, saree: 3.7,
  jacket: 1.6, coat: 2.2, scarf: 1.5, dupatta: 3, heels: 3.1, sandals: 1.6, flats: 1.9, trainers: 0.7, boots: 1.7, bangles: 2.7, necklace: 2.8, earrings: 2.4, ring: 2.3, nosePin: 2.6, bag: 2, belt: 1.8, watch: 1.8, sunglasses: 1, hat: 0.9,
};
const rich: Record<string, number> = { Silk: 0.6, Satin: 0.5, Brocade: 0.8, Velvet: 0.6, Organza: 0.5, Lace: 0.4, Chiffon: 0.3, Georgette: 0.3, Net: 0.4, Metallic: 0.5, Stones: 0.4, Gold: 0.3, Denim: -0.5, Rubber: -0.5, Stretch: -0.4, Cotton: -0.1 };
export const dressiness = (i: Item) => Math.max(0, Math.min(4, dressy[i.type] + (rich[i.fabric ?? ''] ?? 0) + (i.occasions.includes('Wedding') ? 0.3 : 0)));

const ethnicTypes = new Set<TypeId>(['saree', 'sareeBlouse', 'kurta', 'lehenga', 'dupatta', 'nosePin', 'bangles']);
const isShoe = (i: Item) => typeInfo(i.type).category === 'Shoes';

/** Everything except its extras: what covers her head to toe. */
type Base = { parts: Item[]; ethnic: boolean; missing: string | null };

export function bases(items: Item[], plan: Plan): Base[] {
  const of = (...t: TypeId[]) => items.filter((i) => t.includes(i.type));
  const out: Base[] = [];
  const add = (parts: Item[], ethnic = false, missing: string | null = null) => out.push({ parts, ethnic, missing });
  const blouses = of('sareeBlouse');
  const crop = [...blouses, ...of('top')];
  for (const d of of('dress')) add([d]);
  for (const s of of('saree')) blouses.length ? blouses.forEach((b) => add([s, b], true)) : add([s], true, 'a blouse for this saree');
  for (const l of of('lehenga')) crop.length ? crop.forEach((b) => add([l, b], true)) : add([l], true, 'a blouse for this lehenga');
  for (const k of of('kurta')) for (const b of of('leggings', 'trousers', 'jeans')) add([k, b], true);
  const tops = of('top', 'shirt', 'tshirt', 'sweater');
  const bottoms = plan.dress >= 2 ? of('skirt', 'trousers', 'jeans') : of('skirt', 'trousers', 'jeans', 'shorts', 'leggings');
  for (const t of tops) for (const b of bottoms) add([t, b]);
  return out;
}

const days = (item: Item, today: string) => (item.worn.length ? (Date.parse(today) - Date.parse(item.worn.at(-1)!)) / 864e5 : null);

/** How well one item fits the plan and her, on its own. */
function fit(i: Item, plan: Plan, me: Profile, today: string, taste: Taste): number {
  let s = -Math.abs(dressiness(i) - plan.dress) * 0.9;
  if (i.occasions.some((o) => (plan.wear as string[]).includes(o))) s += 1.6;
  else if (i.occasions.length) s -= 0.7;
  const age = days(i, today);
  if (age !== null) s -= age < 3 ? 2.2 : age < 10 ? 1 : age < 21 ? 0.4 : 0;
  s += Math.max(-1.5, Math.min(1.5, (taste[i.id] ?? 0) * 0.5));
  if (me.styles.includes('Sporty') && ['trainers', 'tshirt', 'jacket', 'leggings'].includes(i.type)) s += 0.3;
  if (me.styles.includes('Traditional') && ethnicTypes.has(i.type)) s += 0.5;
  return s;
}

function harmony(items: Item[], me: Profile): number {
  let sum = 0;
  let n = 0;
  for (let a = 0; a < items.length; a++)
    for (let b = a + 1; b < items.length; b++) {
      sum += pair(items[a].color, items[b].color);
      n++;
    }
  const loud = new Set(items.map((i) => i.color).filter((c) => !isNeutral(c))).size;
  const minimal = me.styles.includes('Minimal');
  const bold = me.styles.includes('Bold');
  const crowd = loud > 2 ? (loud - 2) * (bold ? 0.5 : 1.1) : 0;
  return (n ? (sum / n) * 2.2 : 0) - crowd + (minimal && loud <= 1 ? 0.6 : 0) + (bold && loud >= 1 ? 0.4 : 0);
}

const metalOf = (i: Item): 'gold' | 'silver' | null => {
  if (typeInfo(i.type).category !== 'Jewellery' && i.type !== 'watch') return null;
  if (i.fabric === 'Gold' || i.fabric === 'Rose gold' || i.color === 'gold') return 'gold';
  if (i.fabric === 'Silver' || i.fabric === 'Oxidised' || i.color === 'silver' || i.color === 'grey') return 'silver';
  return null;
};

/** Adds the best shoes, bag and jewellery to a base, one at a time, each judged against what is already on. */
function finish(base: Base, items: Item[], plan: Plan, value: (i: Item) => number, me: Profile): Item[] {
  const look = [...base.parts];
  const main = base.parts[0].color;
  const best = (list: Item[], floor: number) => {
    let top: Item | null = null;
    let max = floor;
    for (const i of list) {
      const metals = look.map(metalOf).filter(Boolean);
      const mine = metalOf(i);
      const metal = mine && metals.length ? (metals.includes(mine) ? 0.8 : -1.2) : 0;
      const colour = look.reduce((s, o) => s + pair(o.color, i.color), 0) / look.length;
      const s = value(i) + colour * 1.4 + metal + (i.color === main && !isNeutral(main) ? 0.2 : 0);
      if (s > max) [max, top] = [s, i];
    }
    if (top) look.push(top);
  };
  const kind = (...t: TypeId[]) => items.filter((i) => t.includes(i.type));
  best(items.filter((i) => isShoe(i) && !(base.ethnic && ['trainers', 'boots'].includes(i.type))), -9);
  if (base.ethnic && base.parts[0].type !== 'saree') best(kind('dupatta'), 0.2);
  best(kind('earrings'), -0.6);
  if (base.ethnic || plan.festive) best(kind('bangles'), -0.8);
  if (plan.dress >= 3 && !me.styles.includes('Minimal')) best(kind('necklace'), 0);
  if (plan.festive && base.ethnic) best(kind('nosePin'), 0);
  best(kind('bag'), -1.2);
  if (plan.dress <= 2 && !base.ethnic) best(kind('watch'), 0.6);
  return look;
}

const list = (a: string, b: string) => `${a} and ${b.toLowerCase()}`;
function nameOf(look: Item[]): string {
  const [a, b] = look;
  if (['saree', 'dress', 'lehenga'].includes(a.type)) return a.fabric === 'Silk' || a.fabric === 'Satin' ? `${colors[a.color].label} ${a.fabric.toLowerCase()}` : itemName(a);
  if (!b || a.color === b.color) return a.color === 'multi' ? 'Bright and easy' : `All ${colors[a.color].label.toLowerCase()}`;
  const word = (c: ColorId) => (c === 'multi' ? 'Print' : colors[c].label);
  return list(word(a.color), word(b.color));
}

const tooSimple = (look: Item[], plan: Plan) => look.some((i) => ['Tops', 'Bottoms', 'Dresses'].includes(typeInfo(i.type).category) && dressiness(i) < plan.dress - 1.5);

/** How the two main pieces sit together, or null for a dress on its own. Every screen judges colours by this. */
const mainPair = ([a, b]: Item[]) => (a && b && ['Tops', 'Bottoms', 'Sarees', 'Dresses'].includes(typeInfo(b.type).category) ? pair(a.color, b.color) : null);

/** Two honest sentences: one about her, one about the outfit or the plan. `said` keeps the looks from repeating each other. */
function explain(look: Item[], plan: Plan, me: Profile, today: string, said: Set<string>): string[] {
  const [a, b] = look;
  const colour = (i: Item) => colors[i.color].label;
  const kind = (i: Item) => typeInfo(i.type).label.toLowerCase();
  const plural = (i: Item) => /(s|ings|es)$/.test(kind(i)) && i.type !== 'dress';
  const near = look.find((i) => ['Tops', 'Dresses', 'Sarees'].includes(typeInfo(i.type).category) && flatters(me.tone, i.color));
  const heels = look.find((i) => i.type === 'heels' && !i.unsure);
  const you: [string, string | false | null | undefined][] = [
    ['tone', near && `${colour(near)} looks lovely with your skin tone.`],
    ['traditional', me.styles.includes('Traditional') && ethnicTypes.has(a.type) && 'Traditional is one of your styles.'],
    ['bold', me.styles.includes('Bold') && look.slice(0, 2).some((i) => !isNeutral(i.color)) && 'Strong colour, because you like bold.'],
    ['minimal', me.styles.includes('Minimal') && look.every((i) => isNeutral(i.color)) && 'Calm and simple, the way you like it.'],
    ['height', !!me.heightCm && me.heightCm < 160 && (heels ? 'The heels add a little height.' : b && a.color === b.color && 'One colour from top to toe makes you look taller.')],
    ['tone2', near && `${colour(near)} near your face brightens it.`],
  ];
  const rested = look.find((i) => (days(i, today) ?? 0) >= 28);
  const metals = look.filter(metalOf);
  const jewel = look.find((i) => typeInfo(i.type).category === 'Jewellery' && i.color !== 'multi' && look.some((o) => o !== i && !metalOf(o) && o.color === i.color));
  const shoe = look.find(isShoe);
  const why: [string, string | false | null | undefined][] = [
    ['tradition', plan.loves?.includes(a.color) && `${colour(a)} is just right for ${plan.label}.`],
    ['jewel', jewel && `The ${kind(jewel)} ${plural(jewel) ? 'pick' : 'picks'} up the ${colour(jewel).toLowerCase()} in the outfit.`],
    ['pair', mainPair(look) === 1 && `${colour(a)} and ${colour(b).toLowerCase()} are made for each other.`],
    ['rested', rested && `You have not worn the ${kind(rested)} for ${Math.round(days(rested, today)! / 7)} weeks.`],
    ['metal', metals.length > 1 && new Set(metals.map(metalOf)).size === 1 && `All the jewellery is ${metalOf(metals[0])}, so it reads as a set.`],
    ['dressy', plan.dress >= 3 && dressiness(a) >= 3 && `Dressy enough for ${plan.festive ? 'the celebration' : 'the night'}.`],
    ['shoes', shoe && !shoe.unsure && ['flats', 'sandals', 'trainers'].includes(shoe.type) && (plan.festive ? 'Flat shoes, so you can stand and dance for hours.' : 'Comfortable shoes for a long day.')],
    ['calm', look.filter((i) => !isNeutral(i.color)).length === 1 && look.every((i) => i.color !== 'multi') && 'One colour does the talking and the rest stays quiet.'],
    ['plan', plan.dress >= 2 ? 'Neat from head to toe.' : 'Easy to wear and easy to move in.'],
  ];
  const choose = (list: typeof you) => {
    const real = list.filter((x): x is [string, string] => !!x[1]);
    const pick = real.find(([k]) => !said.has(k)) ?? real[0];
    if (pick) said.add(pick[0]);
    return pick?.[1];
  };
  const first = choose(you) ?? choose(why);
  const second = choose(why.filter(([, text]) => text !== first));
  if (tooSimple(look, plan)) return ['A little simple for this, but the closest match in your wardrobe so far.', first].filter((x): x is string => !!x);
  return [first, second].filter((x): x is string => !!x);
}

/** Two looks feel different when their main pieces differ, not only the earrings. */
const alike = (a: Item[], b: Item[]) => {
  const parts = (l: Item[]) => l.filter((i) => ['Tops', 'Bottoms', 'Dresses', 'Sarees'].includes(typeInfo(i.type).category)).map((i) => i.id);
  const [x, y] = [parts(a), parts(b)];
  return x.filter((i) => y.includes(i)).length / Math.min(x.length, y.length);
};

const tradition = (parts: Item[], plan: Plan) => (parts.some((i) => i.type !== 'sareeBlouse' && plan.loves?.includes(i.color)) ? 2 : 0) - (parts.some((i) => plan.avoids?.includes(i.color)) ? 1.2 : 0);

/** Up to `count` full looks from her own items, best first. Fewer when her wardrobe only makes fewer good ones. */
export function suggest(all: Item[], plan: Plan, me: Profile, today: string, taste: Taste = {}, count = 3): Look[] {
  const items = all.filter((i) => i.status === 'ready');
  const values = new Map(items.map((i) => [i.id, fit(i, plan, me, today, taste)]));
  const value = (i: Item) => values.get(i.id)!;
  const rough = bases(items, plan)
    .map((base) => {
      const s = base.parts.reduce((n, i) => n + value(i) + (flatters(me.tone, i.color) && typeInfo(i.type).category !== 'Bottoms' ? 0.7 : 0), 0) / base.parts.length;
      return { base, score: s * 1.6 + harmony(base.parts, me) + (base.missing ? -1.5 : 0) + (plan.festive && base.ethnic ? 1 : 0) + tradition(base.parts, plan) - (!plan.festive && plan.dress < 2.5 && ['saree', 'lehenga'].includes(base.parts[0].type) ? 2 : 0) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 60);
  const full = rough
    .map(({ base, score }) => {
      const look = finish(base, items, plan, value, me);
      const extras = look.slice(base.parts.length);
      const s = score + harmony(look, me) * 0.6 + extras.reduce((n, i) => n + value(i), 0) * 0.12 + (extras.some(isShoe) ? 1 : 0);
      return { base, look, score: s };
    })
    .sort((a, b) => b.score - a.score);
  const picked: typeof full = [];
  for (const limit of [0, 0.5])
    for (const f of full) {
      if (picked.length >= count) break;
      if (picked.length && f.score < full[0].score - 5) break; // never pad the list with a poor look
      if (!picked.includes(f) && picked.every((p) => alike(p.look, f.look) <= limit)) picked.push(f);
    }
  const said = new Set<string>();
  return picked.sort((a, b) => b.score - a.score).map(({ base, look, score }) => ({
    key: look.map((i) => i.id).sort().join('+'),
    items: look,
    name: nameOf(look),
    reasons: explain(look, plan, me, today, said),
    score,
    missing: base.missing ?? (look.some(isShoe) ? null : 'shoes'),
    simple: tooSimple(look, plan),
  }));
}

/** For the item page: pieces of other kinds whose colours sit best with this one. */
export function goesWith(item: Item, all: Item[], count = 3): Item[] {
  const mine = typeInfo(item.type).category;
  const whole = mine === 'Dresses';
  const usable = all.filter((i) => {
    const c = typeInfo(i.type).category;
    if (i.id === item.id || i.status !== 'ready' || c === mine) return false;
    if (whole && (c === 'Tops' || c === 'Bottoms' || c === 'Sarees')) return false;
    if (item.type === 'saree' && (c === 'Bottoms' || c === 'Dresses' || (c === 'Tops' && i.type !== 'sareeBlouse'))) return false;
    if (['Tops', 'Bottoms'].includes(mine) && (c === 'Dresses' || (c === 'Sarees' && item.type !== 'sareeBlouse'))) return false;
    return true;
  });
  const ranked = usable.map((i) => ({ i, s: pair(item.color, i.color) * 2 - Math.abs(dressiness(item) - dressiness(i)) + i.occasions.filter((o) => item.occasions.includes(o)).length * 0.3 })).sort((a, b) => b.s - a.s);
  const out: Item[] = [];
  for (const { i, s } of ranked) if (s > -1 && out.length < count && !out.some((o) => typeInfo(o.type).category === typeInfo(i.type).category)) out.push(i);
  return out;
}

/** A word on the colours of a look she puts together herself. Never a scolding. */
export function verdict(items: Item[], me: Profile): string {
  const main = mainPair(items);
  if (main !== null) return main === 1 ? 'Made for each other' : main > 0 ? 'Easy match' : main > -0.5 ? 'Something different' : 'A daring mix';
  return harmony(items, me) > 0.6 ? 'Easy match' : 'Something different';
}

/** Changes everything she has not pinned: tries a few random looks and keeps the one whose colours sit best. */
export function shuffle(slots: { items: Item[]; at: number; keep: boolean }[], me: Profile, random = Math.random): number[] {
  let best = slots.map((s) => s.at);
  let top = -Infinity;
  for (let n = 0; n < 14; n++) {
    const next = slots.map((s) => (s.keep || !s.items.length ? s.at : Math.floor(random() * s.items.length)));
    if (next.every((v, i) => v === slots[i].at)) continue;
    const score = harmony(next.map((v, i) => slots[i].items[v]).filter(Boolean), me);
    if (score > top) [top, best] = [score, next];
  }
  return best;
}
