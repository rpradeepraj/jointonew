import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clean, collar, key, loft } from '../store3d/garments';

// Builds a garment around the joints of one person, in photo pixels (y up, +z to the viewer).

const { lerp, clamp } = THREE.MathUtils;
/** reach = [how far outside the cut (1 = the edge), must it lie on the body]; read by bodyMaterial. */
function withReach(g, rings, f) {
  const a = [];
  rings.forEach((ring, r) => ring.forEach((_, i) => a.push(...f(r, i))));
  g.setAttribute('reach', new THREE.Float32BufferAttribute(a, 2));
  return g;
}
const inside = (g) => { if (!g.attributes.reach) g.setAttribute('reach', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return clean(g); };
const V = (p, z = 0) => new THREE.Vector3(p.x, p.y, z);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function fitTop(body, product, { width = 1, length = 1 } = {}) {
  const { j, halfWidth } = body;
  const shirt = product.type === 'shirt';
  const s = product.style;
  const long = shirt && !/half|short sleeve/.test(s);
  const loose = /oversized/.test(s) ? 1.16 : shirt ? 1.07 : 1.02;
  const crop = product.gender === 'women' && !shirt && /crop|stripe/.test(s);

  const S = mid(j.shoulderL, j.shoulderR), Hp = mid(j.hipL, j.hipR);
  const sw = Math.hypot(j.shoulderR.x - j.shoulderL.x, j.shoulderR.y - j.shoulderL.y);
  const axis = new THREE.Vector2(Hp.x - S.x, Hp.y - S.y);
  const torso = axis.length();
  axis.normalize();
  const tiltTop = Math.atan2(j.shoulderR.y - j.shoulderL.y, j.shoulderR.x - j.shoulderL.x);
  const tiltHip = Math.atan2(j.hipR.y - j.hipL.y, j.hipR.x - j.hipL.x);

  // Real outline of the body where the photo shows it, kept within believable limits.
  const half = (t, low, high) => {
    const y = S.y + axis.y * torso * t, x = S.x + axis.x * torso * t;
    return clamp(halfWidth(x, y) ?? sw * 0.5, sw * low, sw * high);
  };
  const chest = half(0.35, 0.5, 0.6), waist = half(0.68, 0.43, 0.66), hip = half(0.98, 0.48, 0.72);
  const hem = torso * (crop ? 0.84 : /oversized|long shirt|tunic|kurt/.test(s) ? 1.34 : 1.16) * length;
  const k = loose * width;
  const dip = sw * (shirt ? 0.05 : 0.13);
  // t → [distance below the shoulder line, half width, neckline dip]
  const frames = [
    [0, -sw * 0.17, sw * 0.185, dip], [0.08, -sw * 0.19, sw * 0.32, dip * 1.1], [0.18, -sw * 0.12, sw * 0.54, dip * 0.8],
    [0.34, torso * 0.3, chest * k, 0], [0.64, torso * 0.68, waist * k * 1.03, 0], [1, hem, hip * k * 1.05, 0]
  ];
  const point = (t, a, ease = 1) => {
    const [d, w, dp] = key(frames, t);
    const tilt = lerp(tiltTop, tiltHip, clamp(d / torso, 0, 1));
    const c = Math.cos(a) * ease, sn = Math.sin(a);
    const fold = 1 + (Math.sin(a * 9 + t * 2.4) * 0.09 + Math.sin(a * 14 + t * 5) * 0.04) * t * t;
    const x = Math.sign(c) * Math.abs(c) ** 0.85 * w;
    const down = d + Math.max(0, dp) * sn ** 3 + (t > 0.95 ? -Math.abs(c) * sw * 0.04 : 0);
    return new THREE.Vector3(
      S.x + axis.x * down + Math.cos(tilt) * x,
      S.y + axis.y * down + Math.sin(tilt) * x,
      Math.max(0, sn) ** 0.9 * w * 0.5 * fold
    );
  };
  // Front half only: the wearer hides the back.
  // Cut wider than needed: the extra is only shown where the photo has clothes to cover.
  const ease = (t) => (body.parts ? key([[0, 1], [0.1, 1], [0.3, 1.3], [0.64, 1.3], [1, 1.06]], t)[0] : 1);
  const rings = Array.from({ length: 40 }, (_, r) => Array.from({ length: 65 }, (_, i) => point(r / 39, Math.PI * (1 - i / 64), ease(r / 39))));
  const torsoCloth = withReach(loft(rings, { closed: false, vScale: hem / sw }), rings, (r, i) => [
    r / 39 < 0.16 ? 0 : Math.abs(Math.cos(Math.PI * (1 - i / 64))) * ease(r / 39), r / 39 < 0.3 ? 1 : 0
  ]);
  const fabric = [torsoCloth];
  if (body.parts) {
    // A panel behind the neckline hides the collar of whatever they already wear.
    const row = (d) => Array.from({ length: 13 }, (_, i) => {
      const x = (i / 6 - 1) * sw * 0.58;
      return new THREE.Vector3(S.x + axis.x * d + Math.cos(tiltTop) * x, S.y + axis.y * d + Math.sin(tiltTop) * x, -sw * 0.3);
    });
    const panel = [-0.6, -0.4, -0.2, 0, 0.2].map((d) => row(d * sw));
    fabric.push(withReach(loft(panel, { closed: false, vScale: 0.8 }), panel, () => [2, 1]));
  }
  const arms = []; // bare limbs that stay in front of the cloth

  [['L', -1], ['R', 1]].forEach(([e, side]) => {
    const sh = j[`shoulder${e}`], el = j[`elbow${e}`], wr = j[`wrist${e}`];
    const upper = Math.hypot(el.x - sh.x, el.y - sh.y);
    // An arm held across the body goes in front of the shirt.
    const over = (p) => (Math.abs(p.x - (S.x + axis.x * (S.y - p.y))) < chest * 0.75 ? sw * 0.5 : sw * 0.08);
    const inner = { x: lerp(sh.x, S.x, 0.2), y: lerp(sh.y, S.y, 0.2) - sw * 0.02 };
    const pts = [V(inner, 0), V({ x: sh.x + side * sw * 0.035, y: sh.y - sw * 0.035 }, sw * 0.03)];
    const armSeen = el.seen > 0.4;
    const elbow = armSeen ? el : { x: sh.x + side * sw * 0.15, y: sh.y - torso * 0.55 };
    if (long) {
      const wrist = armSeen && wr.seen > 0.4 ? wr : { x: elbow.x + side * sw * 0.04, y: elbow.y - torso * 0.5 };
      pts.push(V(elbow, over(elbow)), V({ x: lerp(elbow.x, wrist.x, 0.95), y: lerp(elbow.y, wrist.y, 0.95) }, over(wrist)));
    } else {
      const reach = /oversized/.test(s) ? 0.85 : 0.6;
      const end = { x: lerp(sh.x, elbow.x, reach), y: lerp(sh.y, elbow.y, reach) };
      pts.push(V(mid(sh, end), sw * 0.05), V({ x: end.x + side * sw * 0.02, y: end.y }, over(end)));
    }
    const tip = j[`hand${e}`];
    const line = (a, b) => arms.push(new THREE.Vector4(a.x, a.y, b.x, b.y));
    if (armSeen && wr.seen > 0.3) {
      if (!long) { line(pts[pts.length - 1], el); line(el, wr); }
      line(wr, { x: tip.x + (tip.x - wr.x) * 0.5, y: tip.y + (tip.y - wr.y) * 0.5 });
    }
    const path = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const steps = long ? 40 : 18;
    const radii = long ? [[0, 0.11], [0.16, 0.128 * loose], [0.55, 0.125], [1, 0.082]] : [[0, 0.11], [0.35, 0.135 * loose], [1, 0.16 * loose]];
    const ringsS = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps, c = path.getPoint(t), tan = path.getTangent(t);
      const across = new THREE.Vector3(-tan.y, tan.x, 0).normalize();
      const r = key(radii, t)[0] * sw * Math.sqrt(width) * (body.parts ? 1.45 : 1);
      return Array.from({ length: 24 }, (_, q) => {
        const a = (q / 24) * Math.PI * 2, crease = 1 + Math.sin(t * (long ? 30 : 12) + a * 2) * 0.035;
        return c.clone().addScaledVector(across, Math.cos(a) * r * crease).add(new THREE.Vector3(0, 0, Math.sin(a) * r * 0.8 * crease));
      });
    });
    // Sleeves are drawn wide too, then trimmed to the arm.
    fabric.push(withReach(loft(ringsS, { vScale: (long ? upper * 2 : upper * 0.6) / sw }), ringsS, () => [0, 1]));
  });

  const edge = [], trim = [];
  if (shirt) {
    const c = collar();
    const g = sw * 0.185 / 0.085;
    c.scale(g, g * 0.95, g);
    c.rotateZ(tiltTop);
    c.translate(S.x - axis.x * sw * 0.15, S.y - axis.y * sw * 0.15, sw * 0.02);
    // Keep the front of the collar; the neck hides the rest.
    const p = c.attributes.position, idx = [];
    for (let i = 0; i < c.index.count; i += 3) {
      const tri = [0, 1, 2].map((n) => c.index.getX(i + n));
      if (tri.every((v) => p.getZ(v) > sw * 0.02)) idx.push(...tri);
    }
    c.setIndex(idx);
    edge.push(c);
    const along = (t, dx) => { const q = point(t, Math.PI / 2); return new THREE.Vector3(q.x + dx * Math.cos(tiltTop), q.y + dx * Math.sin(tiltTop), q.z + sw * 0.012); };
    edge.push(loft([-1, 1].map((d) => Array.from({ length: 40 }, (_, i) => along(lerp(0.02, 0.99, i / 39), d * sw * 0.034))), { closed: false, vScale: 0.06 }));
    for (let i = 0; i < 7; i++) {
      const b = new THREE.SphereGeometry(sw * 0.0125, 10, 8);
      const q = along(0.12 + i * 0.135, 0);
      b.translate(q.x, q.y, q.z);
      trim.push(b);
    }
  } else {
    const rib = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => point(0, Math.PI * (1 - i / 24)).add(new THREE.Vector3(0, 0, sw * 0.015))));
    edge.push(new THREE.TubeGeometry(rib, 48, sw * 0.018, 8));
  }
  return { fabric: mergeGeometries(fabric.map(inside)), edge: mergeGeometries(edge.map(inside)), trim: trim.length ? mergeGeometries(trim.map(inside)) : null, arms, armRadius: sw * (long ? 0.075 : 0.17) };
}
