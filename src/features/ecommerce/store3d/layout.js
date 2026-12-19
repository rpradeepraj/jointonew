import { TYPES, typeLabel } from '../config';
import { forGender } from '../utils/catalog';

// The shop is one long room: men on the left wall, women on the right.
// You walk towards -z. Its length grows with the number of products.

export const HALF = 3.7;       // centre line to wall
export const SLOT = 2.0;       // wall space per product
export const DOOR_Z = 6;
export const START_Z = 11.5;   // outside, on the pavement
export const EYE = 1.5;

export function planStore(products, looks) {
  const slots = [], zones = [];
  let z = 3.2;
  const types = [...TYPES.map((t) => t.id), 'other'].filter((t) => products.some((p) => p.type === t));
  types.forEach((type) => {
    const left = products.filter((p) => p.type === type && forGender(p, 'men'));
    const right = products.filter((p) => p.type === type && p.gender === 'women');
    const n = Math.max(left.length, right.length, 2);
    const from = z;
    [[left, -1], [right, 1]].forEach(([group, side]) => group.forEach((product, i) => {
      slots.push({ product, side, z: from - SLOT * (i + 0.5), type });
    }));
    zones.push({ id: type, label: typeLabel(type), from, to: from - n * SLOT, men: left.length, women: right.length });
    z = from - n * SLOT - 1.4;
  });
  const lookFrom = z;
  const frames = looks.map((look, i) => ({ look, side: i % 2 ? 1 : -1, z: lookFrom - 1 - Math.floor(i / 2) * 1.9 }));
  if (looks.length) z = lookFrom - Math.ceil(looks.length / 2) * 1.9 - 0.8;
  const counterZ = z - 2.2;
  return { slots, zones, frames, lookZ: looks.length ? lookFrom : null, counterZ, endZ: counterZ - 2.2 };
}
