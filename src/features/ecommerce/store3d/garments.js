import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Clothes and shoes built from lofted rings, so one model takes any sheet colour.
// Units are metres. Garments hang from y = 0 (the neck) downwards, facing +z.

const lerp = THREE.MathUtils.lerp;

/** Skin a list of rings (each an array of Vector3 of equal length). */
export function loft(rings, { closed = true, vScale = 1 } = {}) {
  const n = rings[0].length;
  const pos = [], uv = [], idx = [];
  rings.forEach((ring, r) => ring.forEach((p, i) => {
    pos.push(p.x, p.y, p.z);
    uv.push(i / (closed ? n : n - 1), (r / (rings.length - 1)) * vScale);
  }));
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = r * n + i, b = r * n + ((i + 1) % n), c = a + n, d = b + n;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Interpolates [t, ...values] keyframes. */
export function key(frames, t) {
  let i = 1;
  while (i < frames.length - 1 && frames[i][0] < t) i++;
  const a = frames[i - 1], b = frames[i];
  // Catmull-Rom through the keyframes, so the silhouette has no creases.
  const p = frames[Math.max(0, i - 2)], q = frames[Math.min(frames.length - 1, i + 1)];
  const span = b[0] - a[0], k = THREE.MathUtils.clamp((t - a[0]) / span, 0, 1), k2 = k * k, k3 = k2 * k;
  return a.slice(1).map((v, j) => {
    const w = b[j + 1];
    const m0 = p === a ? w - v : ((w - p[j + 1]) / (b[0] - p[0])) * span;
    const m1 = q === b ? w - v : ((q[j + 1] - v) / (q[0] - a[0])) * span;
    return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * w + (k3 - k2) * m1;
  });
}

// t → [y, half width, half depth]
const body = (fit) => [
  [0, 0, 0.088, 0.066], [0.06, -0.022, 0.135, 0.078], [0.16, -0.062, 0.222, 0.09],
  [0.3, -0.18, 0.242 * fit, 0.115], [0.6, -0.42, 0.238 * fit, 0.112], [1, -0.74, 0.262 * fit, 0.118]
];

function bodyPoint(frames, t, a, puff = 1) {
  const [y, w, d] = key(frames, t);
  const c = Math.cos(a), s = Math.sin(a);
  // Folds deepen towards the hem, as cloth does on a hanger.
  const fold = 1 + (Math.sin(a * 9 + t * 2.4) * 0.07 + Math.sin(a * 5 - 1) * 0.06) * t * t;
  return new THREE.Vector3(
    Math.sign(c) * Math.abs(c) ** 0.82 * w * puff,
    y + (t > 0.95 ? Math.abs(c) * 0.025 : 0),
    Math.sign(s) * Math.abs(s) ** 0.9 * d * fold * puff
  );
}

function sleeve(side, long, fit) {
  const path = new THREE.CatmullRomCurve3(long
    ? [[0.15, -0.1, 0], [0.25, -0.17, 0], [0.303, -0.36, 0.012], [0.326, -0.56, 0.02], [0.332, -0.73, 0.03]].map((p) => new THREE.Vector3(...p))
    : [[0.15, -0.1, 0], [0.26, -0.165, 0], [0.335, -0.3, 0.008]].map((p) => new THREE.Vector3(...p)));
  const steps = long ? 16 : 8;
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const c = path.getPoint(t), tan = path.getTangent(t);
    const across = new THREE.Vector3(-tan.y, tan.x, 0).normalize();
    const r = long ? lerp(0.082, 0.048, t) : lerp(0.088, 0.082, t);
    rings.push(Array.from({ length: 18 }, (_, k) => {
      const a = (k / 18) * Math.PI * 2;
      const wrinkle = 1 + Math.sin(t * 22 + a) * 0.045 * t;
      const p = c.clone().addScaledVector(across, Math.cos(a) * r * wrinkle);
      p.z += Math.sin(a) * r * 0.78 * wrinkle;
      p.x *= side * fit;
      return p;
    }));
  }
  const g = loft(rings, { vScale: long ? 1 : 0.45 });
  if (side < 0) g.index.array.reverse();
  g.computeVertexNormals();
  return g;
}

function hanger() {
  const arm = (s) => {
    const curve = new THREE.CatmullRomCurve3([[0, 0.03, 0], [0.06 * s, 0.012, 0], [0.19 * s, -0.075, 0]].map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, 8, 0.011, 6);
  };
  return mergeGeometries([arm(1), arm(-1)]);
}
function hook() {
  const pts = [[0, 0.02, 0], [0, 0.12, 0], [0.012, 0.15, 0], [0.035, 0.172, 0], [0.028, 0.205, 0], [0, 0.216, 0], [-0.028, 0.2, 0]];
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 18, 0.0035, 5);
}

/** Folded collar with two points, open at the front. */
export function collar() {
  const n = 40, gap = 0.2;
  const ring = (f) => Array.from({ length: n }, (_, i) => f(gap + (i / (n - 1)) * (Math.PI * 2 - gap * 2)));
  const at = (a, r, y) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r * 0.8);
  const near = (a) => Math.exp(-(((Math.min(a, Math.PI * 2 - a) - gap) / 0.42) ** 2));
  return loft([
    ring((a) => at(a, 0.083, -0.01)), ring((a) => at(a, 0.085, 0.034)),
    ring((a) => at(a, 0.094, 0.032 - near(a) * 0.006)), ring((a) => at(a, 0.112 + near(a) * 0.02, -0.018 - near(a) * 0.052))
  ], { closed: false, vScale: 0.15 });
}

function makeGarment(kind, { long, fit, length }) {
  const frames = body(fit).map(([t, y, w, d]) => [t, y * length, w, d]);
  const rings = Array.from({ length: 22 }, (_, r) => Array.from({ length: 44 }, (_, i) => bodyPoint(frames, (r / 21) ** 1.15, (i / 44) * Math.PI * 2)));
  const fabric = [loft(rings), sleeve(1, long, fit), sleeve(-1, long, fit)];
  const edge = []; // collar and button strip, drawn a shade darker so they read
  const trim = [];

  if (kind === 'tee') {
    const neck = new THREE.TorusGeometry(1, 0.11, 6, 36);
    neck.rotateX(Math.PI / 2);
    neck.scale(0.089, 0.06, 0.068);
    edge.push(neck);
  } else {
    edge.push(collar());
    const front = (t, dx, lift) => { const p = bodyPoint(frames, t, Math.PI / 2); return new THREE.Vector3(dx, p.y, p.z + lift); };
    const strip = [-0.017, 0.017].map((dx) => Array.from({ length: 24 }, (_, i) => front(lerp(0.05, 0.985, i / 23), dx, 0.0035)));
    edge.push(loft(strip.reverse(), { closed: false, vScale: 0.05 }));
    for (let i = 0; i < 7; i++) {
      const b = new THREE.CylinderGeometry(0.0062, 0.0062, 0.004, 10);
      b.rotateX(Math.PI / 2);
      const p = front(0.1 + i * 0.135, 0, 0.006);
      b.translate(p.x, p.y, p.z);
      trim.push(b);
    }
  }
  return { fabric: mergeGeometries(fabric.map(clean)), edge: mergeGeometries(edge.map(clean)), trim: trim.length ? mergeGeometries(trim.map(clean)) : null };
}

// mergeGeometries needs identical attributes on every part.
export function clean(g) {
  Object.keys(g.attributes).forEach((k) => { if (!['position', 'normal', 'uv', 'color', 'reach'].includes(k)) g.deleteAttribute(k); });
  return g;
}

// ---------- Shoes: heel at x = -0.14, toe at x = +0.14, standing on y = 0 ----------

const FOOT = [[0, 0], [0.012, 0.013], [0.05, 0.024], [0.14, 0.031], [0.34, 0.029], [0.55, 0.036], [0.72, 0.043], [0.85, 0.04], [0.94, 0.028], [0.985, 0.014], [1, 0]];
const outline = (s) => Math.max(0.0004, key(FOOT, s)[0]); // half width along the foot, rounded at both ends
const along = (i, n) => (1 - Math.cos((Math.PI * i) / n)) / 2; // more slices where it curves

const SHOES = {
  sneaker: { sole: 0.03, h: [[0, 0.07], [0.12, 0.078], [0.42, 0.07], [0.7, 0.042], [1, 0.028]], open: [0.06, 0.44], lift: 0, soleColour: '#f3f1ea', laces: true },
  formal: { sole: 0.014, h: [[0, 0.062], [0.12, 0.066], [0.42, 0.058], [0.72, 0.034], [1, 0.02]], open: [0.06, 0.42], lift: 0.016, block: 0.05, soleColour: '#2a1a12' },
  boot: { sole: 0.016, h: [[0, 0.12], [0.2, 0.15], [0.36, 0.135], [0.52, 0.07], [0.74, 0.038], [1, 0.024]], open: [0.04, 0.36], lift: 0.016, block: 0.055, soleColour: '#20140e', shaft: true },
  flat: { sole: 0.008, h: [[0, 0.036], [0.12, 0.038], [0.4, 0.026], [0.72, 0.026], [1, 0.016]], open: [0.05, 0.7], lift: 0.004, soleColour: '#2b2320' },
  heel: { sole: 0.008, h: [], lift: 0.085, spike: true, soleColour: '#1d1a1a', straps: [[0.78, 0.034], [0.55, 0.05], [0.12, 0.085]] },
  platform: { sole: 0.04, h: [], lift: 0.018, soleColour: '#c99b66', straps: [[0.76, 0.04], [0.62, 0.046], [0.1, 0.07]], wide: true }
};

function makeShoe(kind) {
  const c = SHOES[kind];
  const lift = (s) => c.lift * (1 - THREE.MathUtils.smoothstep(s, 0.18, 0.72));
  const X = (s) => -0.14 + s * 0.28;
  const upper = [], sole = [], dark = [], tread = [];
  const S = 44;
  const top = (s) => key(c.h, s)[0] * Math.min(1, Math.sqrt((1 - s) / 0.13) * 0.9 + 0.1) * Math.min(1, (s / 0.03) ** 0.5 * 0.35 + 0.65);

  // Sole: a ribbon with thickness that follows the foot shape.
  const soleRings = Array.from({ length: S + 1 }, (_, i) => {
    const s = along(i, S), w = outline(s) * 1.07, y0 = lift(s), y1 = y0 + c.sole;
    return [[-w, y0], [w, y0], [w, y1], [-w, y1]].map(([z, y]) => new THREE.Vector3(X(s), y, z));
  });
  sole.push(loft(soleRings).toNonIndexed());

  // Grip pattern underneath, seen when the shoe is turned over. A raised heel only has it in front.
  for (let s = c.lift > 0.01 ? 0.56 : 0.08; s < 0.95; s += 0.045) {
    const w = outline(s) * 0.86;
    [-1, 1].forEach((half) => {
      const bar = new THREE.BoxGeometry(0.0045, 0.0016, w);
      bar.rotateY(half * 0.35);
      bar.translate(X(s), lift(s), (half * w) / 2);
      tread.push(bar.toNonIndexed());
    });
  }

  if (c.h.length) {
    const rings = Array.from({ length: S + 1 }, (_, i) => {
      const s = along(i, S), w = outline(s), base = lift(s) + c.sole, h = top(s);
      return Array.from({ length: 25 }, (_, k) => {
        const a = (k / 24) * Math.PI;
        return new THREE.Vector3(X(s) - (c.shaft && s < 0.36 ? (Math.sin(a) ** 2) * 0.004 : 0), base + h * Math.sin(a) ** 0.62, Math.cos(a) * w * (1 - 0.25 * Math.sin(a) ** 3));
      });
    });
    upper.push(loft(rings, { closed: false }));
    // Foot opening: a dark inset that sits just over the top line.
    const [o0, o1] = c.open;
    const mouth = Array.from({ length: 15 }, (_, i) => {
      const u = i / 14, s = lerp(o0, o1, u), w = outline(s) * 0.7 * Math.sin(Math.PI * Math.min(1, Math.max(0.02, u))) ** 0.45;
      const y = lift(s) + c.sole + top(s) + 0.0014;
      return [-1, -0.5, 0, 0.5, 1].map((k) => new THREE.Vector3(X(s), y - Math.abs(k) ** 2 * 0.0035, k * w));
    });
    dark.push(loft(mouth, { closed: false }));
    if (c.laces) {
      for (let i = 0; i < 5; i++) {
        const s = 0.47 + i * 0.052;
        const bar = new THREE.CapsuleGeometry(0.0028, 0.03, 3, 6);
        bar.rotateX(Math.PI / 2);
        bar.translate(X(s), lift(s) + c.sole + top(s) + 0.0005, 0);
        sole.push(bar.toNonIndexed());
      }
    }
  } else {
    c.straps.forEach(([s, h], i) => {
      const w = outline(s) * 1.02, width = c.wide ? 0.022 : 0.007, base = lift(s) + c.sole * 0.8;
      const arc = (dx) => Array.from({ length: 19 }, (_, k) => {
        const a = (k / 18) * Math.PI;
        const slant = (i === 1 ? 1 : -0.6) * Math.cos(a) * (c.wide ? 0.026 : 0.012);
        return new THREE.Vector3(X(s) + dx + slant, base + Math.sin(a) * h, Math.cos(a) * w);
      });
      upper.push(loft([arc(-width / 2), arc(width / 2)], { closed: false }));
    });
  }
  if (c.block) {
    const b = new THREE.BoxGeometry(c.block, c.lift, 0.056);
    b.translate(-0.108, c.lift / 2, 0);
    sole.push(b.toNonIndexed());
  }
  if (c.spike) {
    const b = new THREE.CylinderGeometry(0.018, 0.007, c.lift, 10);
    b.translate(-0.12, c.lift / 2, 0);
    sole.push(b.toNonIndexed());
  }
  const join = (list) => (list.length ? mergeGeometries(list.map((g) => clean(g.index ? g.toNonIndexed() : g))) : null);
  return { upper: join(upper), sole: join(sole), dark: join(dark), tread: join(tread), soleColour: c.soleColour };
}

// ---------- Lookups (each shape is built once) ----------

const cache = new Map();
const once = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };

export function garmentFor(p) {
  const women = p.gender === 'women';
  if (p.type === 'shirt') {
    const long = !/half|short sleeve/.test(p.style);
    const length = /long shirt|tunic|kurt/.test(p.style) ? 1.18 : 1;
    return once(`shirt${long}${women}${length}`, () => makeGarment('shirt', { long, fit: women ? 0.9 : 1, length }));
  }
  const big = /oversized/.test(p.style), short = /crop|short tee|stripe/.test(p.style) && women;
  return once(`tee${women}${big}${short}`, () => makeGarment('tee', { long: false, fit: big ? 1.12 : women ? 0.88 : 1, length: short ? 0.78 : 0.95 }));
}

export function shoeFor(p) {
  const s = p.style;
  const kind = /platform|sandal|slipper/.test(s) ? 'platform' : /heel/.test(s) ? 'heel' : /boot/.test(s) ? 'boot'
    : /flat|ballet/.test(s) ? 'flat' : /formal|brogue|loafer|oxford|derby/.test(s) ? 'formal' : 'sneaker';
  return once(`shoe${kind}`, () => makeShoe(kind));
}

export const hangerParts = () => once('hanger', () => ({ wood: hanger(), metal: hook() }));
