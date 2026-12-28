import type { ColorId, Occasion } from '../data/catalog';

/** dress: how dressy the plan is, from 0 (home) to 4 (a wedding). wear: the item labels that fit it. */
export type Plan = { id: string; label: string; dress: number; festive: boolean; wear: Occasion[]; tint: string; only?: string[]; loves?: ColorId[]; avoids?: ColorId[] };

const p = (id: string, label: string, dress: number, festive: boolean, wear: Occasion[], tint: string, more: Pick<Plan, 'only' | 'loves' | 'avoids'> = {}): Plan => ({ id, label, dress, festive, wear, tint, ...more });
const southAsia = ['IN', 'PK', 'BD', 'LK', 'NP'];

export const mainPlans: Plan[] = [
  p('office', 'Office', 2, false, ['Office'], '#ffdf8a'),
  p('date', 'Date night', 2.5, false, ['Dinner', 'Party'], '#ffc0bb'),
  p('wedding', 'Wedding', 4, true, ['Wedding'], '#ffb8de', { avoids: ['black', 'white'] }),
  p('festival', 'Festival', 3, true, ['Festival', 'Wedding'], '#cfe8a9'),
  p('party', 'Party', 3, false, ['Party', 'Dinner'], '#d6d0fb'),
  p('everyday', 'Everyday', 1, false, ['Everyday'], '#bcd3f5'),
];
const extraPlans: Plan[] = [
  p('haldi', 'Haldi', 2.5, true, ['Festival'], '#ffe27a', { only: southAsia, loves: ['yellow', 'gold', 'orange'], avoids: ['black'] }),
  p('sangeet', 'Sangeet', 3.5, true, ['Festival', 'Wedding', 'Party'], '#ffbfe0', { only: southAsia }),
  p('puja', 'Puja', 2.5, true, ['Festival'], '#cfe8a9', { only: southAsia, loves: ['red', 'yellow', 'orange', 'maroon'], avoids: ['black'] }),
  p('engagement', 'Engagement', 3.5, true, ['Wedding', 'Festival', 'Party'], '#ffb8de'),
  p('interview', 'Interview', 2.5, false, ['Office'], '#ffdf8a'),
  p('dinner', 'Dinner', 2.5, false, ['Dinner'], '#ffc0bb'),
  p('brunch', 'Brunch', 1.5, false, ['Everyday', 'Dinner'], '#bcd3f5'),
  p('birthday', 'Birthday', 3, false, ['Party', 'Dinner'], '#a9e2d8'),
  p('travel', 'Travel', 0.5, false, ['Everyday'], '#d6d0fb'),
  p('graduation', 'Graduation', 2.5, false, ['Dinner', 'Office', 'Party'], '#a9e2d8'),
  p('eid', 'Eid', 3, true, ['Festival', 'Wedding'], '#cfe8a9', { loves: ['green', 'white', 'gold'] }),
  p('christmas', 'Christmas', 2.5, false, ['Party', 'Dinner'], '#ffbdb3', { loves: ['red', 'green', 'gold', 'maroon'] }),
  p('prom', 'Prom', 3.5, false, ['Party', 'Wedding'], '#e6dcf4', { only: ['US', 'CA', 'GB', 'AU', 'IE', 'NZ'] }),
  p('thanksgiving', 'Thanksgiving', 2, false, ['Dinner', 'Everyday'], '#f6d8c2', { only: ['US', 'CA'] }),
];

export const region = () => {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().locale.match(/-([A-Z]{2})\b/)?.[1] ?? '';
  } catch {
    return '';
  }
};
export const morePlans = (country = region()) => extraPlans.filter((x) => !x.only || x.only.includes(country));
export const planById = (id: string) => [...mainPlans, ...extraPlans].find((x) => x.id === id) ?? mainPlans[5];
