import { printTexture } from '../store3d/textures';
import { blur, blurInside, clamp, distance, lerp, quantile, resize, sharpen, smooth } from './pixels';

// Dresses the person in a photo. Their own top is turned into the chosen one, so its real
// folds, shadows and outline stay. Only what is missing is added: sleeves, collar, length.
// Everything works on a crop around the upper body, in photo pixels with y pointing down.

const pair = (f) => [['L', -1], ['R', 1]].map(([e, side]) => f(e, side));

/** Everything about the person and their clothes that doesn't depend on the product. */
export function study(canvas, body) {
  const { j, parts } = body;
  const x0 = Math.max(0, Math.floor(parts.x)), y0 = Math.max(0, Math.floor(parts.y));
  const w = Math.min(canvas.width, Math.ceil(parts.x + parts.side)) - x0, h = Math.min(canvas.height, Math.ceil(parts.y + parts.side)) - y0;
  const n = w * h;
  const px = canvas.getContext('2d').getImageData(x0, y0, w, h).data;
  const rgb = [0, 1, 2].map((c) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = px[i * 4 + c] / 255; return a; });
  const luma = new Float32Array(n);
  for (let i = 0; i < n; i++) luma[i] = rgb[0][i] * 0.3 + rgb[1][i] * 0.59 + rgb[2][i] * 0.11;

  // Joints inside the crop.
  const J = {};
  Object.entries(j).forEach(([k, p]) => { J[k] = { x: p.x - x0, y: p.y - y0, seen: p.seen }; });
  const S = { x: (J.shoulderL.x + J.shoulderR.x) / 2, y: (J.shoulderL.y + J.shoulderR.y) / 2 };
  const H = { x: (J.hipL.x + J.hipR.x) / 2, y: (J.hipL.y + J.hipR.y) / 2 };
  const sw = Math.hypot(J.shoulderR.x - J.shoulderL.x, J.shoulderR.y - J.shoulderL.y);
  const torso = Math.hypot(H.x - S.x, H.y - S.y);
  const ax = (H.x - S.x) / torso, ay = (H.y - S.y) / torso; // down the body
  const down = (x, y) => (x - S.x) * ax + (y - S.y) * ay;
  const across = (x, y) => (x - S.x) * ay - (y - S.y) * ax;
  const spot = (a, d) => ({ x: S.x + a * ay + d * ax, y: S.y - a * ax + d * ay });

  // Coarse masks → photo-sharp masks.
  const coarse = parts.masks.map((m) => {
    const out = new Float32Array(n), k = parts.size / parts.side;
    for (let y = 0; y < h; y++) {
      const v = clamp((y + y0 - parts.y + 0.5) * k - 0.5, 0, parts.size - 1), a = Math.floor(v), b = Math.min(parts.size - 1, a + 1), fy = v - a;
      for (let x = 0; x < w; x++) {
        const u = clamp((x + x0 - parts.x + 0.5) * k - 0.5, 0, parts.size - 1), c = Math.floor(u), e = Math.min(parts.size - 1, c + 1), fx = u - c;
        out[y * w + x] = lerp(lerp(m[a * parts.size + c], m[a * parts.size + e], fx), lerp(m[b * parts.size + c], m[b * parts.size + e], fx), fy);
      }
    }
    return out;
  });
  const [person, head, skin, cloth] = sharpen(coarse, rgb, w, h, Math.max(4, (parts.side / parts.size) * 3.2));

  // Which arm, and how far along it: 0 shoulder, 1 elbow, 2 wrist. 9 = not an arm.
  const along = new Float32Array(n).fill(9), run = new Float32Array(n), off = new Float32Array(n), arm = new Uint8Array(n), hand = new Uint8Array(n);
  const arms = pair((e, side) => {
    const sh = J[`shoulder${e}`], seen = J[`elbow${e}`].seen > 0.35;
    const el = seen ? J[`elbow${e}`] : { x: sh.x + side * sw * 0.12, y: sh.y + torso * 0.55 };
    const wr = seen && J[`wrist${e}`].seen > 0.35 ? J[`wrist${e}`] : { x: el.x + side * sw * 0.03, y: el.y + torso * 0.5 };
    const tip = J[`hand${e}`];
    return { side, sh, el, wr, tip, size: [Math.hypot(el.x - sh.x, el.y - sh.y), Math.hypot(wr.x - el.x, wr.y - el.y)], handSeen: J[`wrist${e}`].seen > 0.35, edge: across(sh.x, sh.y) };
  });
  // Folded arms: the hand is tucked behind or lies on the other arm, where it can't be told apart.
  const seg = (x, y, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = ((x - a.x) * dx + (y - a.y) * dy) / l2, c = clamp(t);
    return [c, Math.hypot(x - a.x - dx * c, y - a.y - dy * c), ((x - a.x) * dy - (y - a.y) * dx) / Math.sqrt(l2), t];
  };
  arms.forEach((m, k) => { const u = arms[1 - k]; m.tucked = Math.min(seg(m.tip.x, m.tip.y, u.sh, u.el)[1], seg(m.tip.x, m.tip.y, u.el, u.wr)[1]) < sw * 0.14; });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (person[i] < 0.02 && cloth[i] < 0.02) continue;
    let best = 1e9;
    const a = across(x, y), d = down(x, y);
    arms.forEach((m, k) => {
      const up = seg(x, y, m.sh, m.el), fore = seg(x, y, m.el, m.wr);
      const outside = m.side * (a - m.edge) > -sw * 0.03;
      const bare = skin[i] > 0.5 && d > sw * 0.12;
      if (up[1] < sw * 0.27 && (outside || (bare && up[0] > 0.3)) && up[1] < best) { best = up[1]; along[i] = Math.min(up[0], up[3]); run[i] = up[3] * m.size[0]; off[i] = up[2]; arm[i] = k + 1; }
      if (fore[1] < sw * 0.19 && (outside || bare || fore[1] < sw * 0.11) && fore[1] < best) { best = fore[1]; along[i] = 1 + fore[0]; run[i] = m.size[0] + fore[3] * m.size[1]; off[i] = fore[2]; arm[i] = k + 1; }
      if (m.handSeen && !m.tucked) {
        const end = { x: m.wr.x + (m.tip.x - m.wr.x) * 1.6, y: m.wr.y + (m.tip.y - m.wr.y) * 1.6 };
        const p = seg(x, y, m.wr, end);
        if (p[3] > 0 && p[1] < sw * 0.17) hand[i] = 1;
      }
    });
  }

  // The neck: its centre and half width, just above the shoulder line.
  let sum = 0, count = 0;
  const rows = {};
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, a = across(x, y), d = down(x, y);
    if (d > -sw * 0.36 && d < -sw * 0.2 && Math.abs(a) < sw * 0.42 && skin[i] + head[i] > 0.5 && cloth[i] < 0.4) { sum += a; count++; rows[y] = (rows[y] || 0) + 1; }
  }
  const widths = Object.values(rows).sort((a, b) => a - b);
  const neck = count > sw * 0.8
    ? { a: clamp(sum / count, -sw * 0.2, sw * 0.2), w: clamp((widths[widths.length >> 1] || 0) / 2, sw * 0.15, sw * 0.23) }
    : { a: 0, w: sw * 0.19 };

  const own = { w, h, x0, y0, n, rgb, luma, person, head, skin, cloth, along, run, off, arm, hand, arms, neck, sw, torso, S, down, across, spot };
  own.waist = findWaist(own);
  // How far their own sleeves reach.
  own.sleeves = arms.map((m) => {
    let reach = 0;
    for (let t = 0.05; t < 1.95; t += 0.05) {
      const [a, b, f] = t < 1 ? [m.sh, m.el, t] : [m.el, m.wr, t - 1];
      const i = Math.round(lerp(a.y, b.y, f)) * w + Math.round(lerp(a.x, b.x, f));
      if (i >= 0 && i < n && cloth[i] > 0.5) reach = t; else if (t > reach + 0.2) break;
    }
    return reach;
  });
  let bright = quantile(luma, () => true, 0.95);
  bright = clamp(bright / 0.88, 0.5, 1);
  // Cloth past the end of their sleeve belongs to the body, not the arm.
  for (let i = 0; i < n; i++) if (arm[i] && cloth[i] > skin[i] && along[i] > own.sleeves[arm[i] - 1] + 0.15) {
    const m = arms[arm[i] - 1], x = i % w;
    if (m.side * (across(x, (i - x) / w) - m.edge) < sw * 0.1) { arm[i] = 0; along[i] = 9; }
  }
  // A collar of their own stands up beside the neck, where a T-shirt has no cloth.
  let stand = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = down(x, y) / sw; if (d > -0.5 && d < -0.3 && Math.abs(across(x, y) - neck.a) < neck.w * 1.7 && cloth[y * w + x] > 0.6) stand++; }
  own.stand = stand / sw ** 2;
  own.upper = splitAtWaist(own);
  if (waistInPhoto(own)) {
    own.waist.set(gentle(own.waist, (x) => { const i = Math.round(own.waist[x] - torso * 0.04) * w + x; return i > 0 && i < n && cloth[i] > 0.6 && !arm[i] && Math.abs(across(x, own.waist[x])) < sw * 0.62; }, torso * 0.02));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!(arm[i] && Math.abs(across(x, y)) > sw * 0.4)) own.upper[i] = smooth(1.2, -1.2, y - own.waist[x]); }
  }
  return Object.assign(own, { bright });
}

/** Removes spikes from a line (running median), then rounds it. */
function steady(line, r) {
  const n = line.length, out = new Float32Array(n);
  for (let x = 0; x < n; x++) { const v = Array.from(line.subarray(Math.max(0, x - r), Math.min(n, x + r + 1))).sort((a, b) => a - b); out[x] = v[v.length >> 1]; }
  return blur(out, n, 1, Math.max(1, r >> 1));
}

/** A hem is one gentle curve: fits it through the line, ignoring stray columns, and stays close to it. */
function gentle(line, use, slack) {
  const n = line.length, N = 5, at = [];
  for (let x = 0; x < n; x += 2) if (use(x)) at.push(x);
  if (at.length < 12) return line;
  const lo = at[0], span = at[at.length - 1] - lo || 1, u = (x) => clamp(((x - lo) / span) * 2 - 1, -1, 1);
  let k = new Array(N).fill(0), weight = at.map(() => 1);
  for (let turn = 0; turn < 8; turn++) {
    const M = Array.from({ length: N }, () => new Array(N + 1).fill(0));
    at.forEach((x, i) => { const p = [1]; for (let q = 1; q < N; q++) p.push(p[q - 1] * u(x)); for (let a = 0; a < N; a++) { for (let b = 0; b < N; b++) M[a][b] += weight[i] * p[a] * p[b]; M[a][N] += weight[i] * p[a] * line[x]; } });
    for (let a = 0; a < N; a++) {
      M[a][a] += at.length * 0.004 * a * a + 1e-3; // prefers the plainest curve
      for (let b = 0; b < N; b++) if (b !== a) { const f = M[b][a] / M[a][a]; for (let c = a; c <= N; c++) M[b][c] -= f * M[a][c]; }
    }
    k = M.map((row, a) => row[N] / row[a]);
    weight = at.map((x) => 1 / (1 + ((line[x] - k.reduceRight((v, c) => v * u(x) + c, 0)) / slack) ** 2));
  }
  return line.map((y, x) => { const c = k.reduceRight((v, q) => v * u(x) + q, 0); const e = (y - c) / slack; return c + (Math.abs(e) < 1 ? (y - c) * 0.6 * (1 - e * e) : 0); });
}

/** The line where their top ends and the trousers or skirt begin, one row number per column. */
function findWaist({ w, h, rgb, cloth, torso, sw, down, across }) {
  const s = Math.max(1, Math.round(torso / 130)), W = Math.floor(w / s), H = Math.floor(h / s);
  const small = (m) => resize(s > 1 ? blur(m, w, h, s >> 1) : m, w, h, W, H);
  const c = rgb.map(small), k = small(cloth), win = Math.max(3, Math.round((torso * 0.07) / s));
  // Running sums down each column: the mean colour just above against just below.
  const sums = [...c, k].map((m, q) => {
    const a = new Float32Array(W * (H + 1));
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { const i = y * W + x; a[(y + 1) * W + x] = a[y * W + x] + (q < 3 ? m[i] * k[i] : m[i]); }
    return a;
  });
  const mean = (x, a, b) => { const g = sums.map((m) => m[b * W + x] - m[a * W + x]); return g[3] > (b - a) * 0.5 ? g.slice(0, 3).map((v) => v / g[3]) : null; };
  const BAD = 1e6, cost = new Float32Array(W * H).fill(BAD);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    const d = down(x * s, y * s) / torso;
    if (d < 0.66 || d > 1.5) continue;
    let contrast = 0;
    if (y > win && y < H - win && Math.abs(across(x * s, y * s)) < sw * 0.75) {
      const a = mean(x, y - win, y), b = mean(x, y, y + win);
      if (a && b) contrast = Math.min(0.5, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    }
    cost[y * W + x] = (d - 1.06) ** 2 * 0.5 - contrast;
  }
  // Cheapest connected line from left to right.
  const from = new Int16Array(W * H), total = cost.slice(), bend = 5;
  for (let x = 1; x < W; x++) for (let y = 0; y < H; y++) {
    if (cost[y * W + x] >= BAD) continue;
    let best = BAD * 9, at = y;
    for (let q = Math.max(0, y - bend); q <= Math.min(H - 1, y + bend); q++) {
      const v = total[q * W + x - 1] + Math.abs(q - y) * 0.01;
      if (v < best) { best = v; at = q; }
    }
    total[y * W + x] += best; from[y * W + x] = at;
  }
  let y = -1;
  for (let q = 0, best = BAD; q < H; q++) if (total[q * W + W - 1] < best) { best = total[q * W + W - 1]; y = q; }
  const line = new Float32Array(W);
  if (y < 0) line.fill(h); // the photo ends above the hips
  else for (let x = W - 1; x >= 0; x--) { line[x] = y * s; y = from[y * W + x]; }
  return resize(steady(line, Math.max(2, Math.round((sw * 0.06) / s))), W, 1, w, 1);
}

const waistInPhoto = ({ waist, h }) => waist.some((y) => y < h - 4);

/** 1 = their top, 0 = trousers. The waist line decides, and close to it the colour of the cloth does. */
function splitAtWaist({ w, h, n, rgb, cloth, skin, waist, torso, sw, arm, across }) {
  const up = new Float32Array(n), near = torso * 0.1;
  const sum = [[0, 0, 0, 0], [0, 0, 0, 0]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, d = y - waist[x];
    up[i] = arm[i] && Math.abs(across(x, y)) > sw * 0.4 ? 1 : smooth(1.2, -1.2, d);
    if (cloth[i] > 0.9 && skin[i] < 0.1 && Math.abs(d) > near * 0.35 && Math.abs(d) < near * 2) { const m = sum[d < 0 ? 0 : 1]; m[3]++; for (let c = 0; c < 3; c++) m[c] += rgb[c][i]; }
  }
  const [A, B] = sum.map((m) => m.slice(0, 3).map((v) => v / (m[3] || 1)));
  const apart = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
  if (!sum[0][3] || !sum[1][3] || apart < 0.12) return up;
  const vote = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let t = 0;
    for (let c = 0; c < 3; c++) t += (rgb[c][i] - B[c]) * (A[c] - B[c]);
    vote[i] = clamp(t / apart ** 2);
  }
  // In each column, the row that best parts one colour from the other.
  const calm = blur(vote, w, h, Math.max(1, Math.round(sw * 0.006))), range = Math.round(torso * 0.13), line = waist.slice();
  for (let x = 0; x < w; x++) {
    const mid = Math.round(waist[x]);
    let sumUp = 0, best = -1e9;
    for (let y = Math.max(0, mid - range); y < Math.min(h, mid + range); y++) {
      const i = y * w + x;
      const score = sumUp - Math.abs(y - mid) * 0.12;
      if (score > best) { best = score; line[x] = y; }
      if (cloth[i] > 0.5 && !arm[i]) sumUp += calm[i] - 0.5;
    }
  }
  waist.set(steady(line, Math.max(2, Math.round(sw * 0.022))));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!(arm[i] && Math.abs(across(x, y)) > sw * 0.4)) up[i] = smooth(1.2, -1.2, y - waist[x]);
  }
  return up;
}

/** Grows then shrinks a mask, which closes hairline gaps. */
function close(src, w, h, r) {
  const run = (m, f) => {
    const a = new Float32Array(m.length), b = new Float32Array(m.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = m[y * w + x]; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) v = f(v, m[y * w + k]); a[y * w + x] = v; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = a[y * w + x]; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) v = f(v, a[k * w + x]); b[y * w + x] = v; }
    return b;
  };
  return run(run(src, Math.max), Math.min);
}

/** How strongly the cloth varies: plain cloth with folds is low, a print is high. */
function rough(v, base, inside, e) {
  let sq = 0, c = 0;
  for (let i = 0; i < v.length; i++) if (inside[i]) { sq += Math.log((v[i] + e) / (base[i] + e)) ** 2; c++; }
  return Math.sqrt(sq / c);
}

/** How the chosen product is cut. Lengths in shoulder widths or torso lengths. */
function cutOf(p) {
  const s = `${p.style} ${p.name}`.toLowerCase(), shirt = p.type === 'shirt';
  const big = /oversized/.test(s);
  return {
    collar: shirt && !/v-?neck/.test(s),
    rib: !shirt,
    sleeve: shirt && !/half|short.?sleeve/.test(s) ? 1.93 : big ? 0.85 : 0.6,
    hem: /oversized|long shirt|tunic|kurt/.test(s) ? 1.32 : shirt ? 1.14 : 1.08,
    loose: big ? 0.07 : 0
  };
}

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Returns a canvas the size of the photo with the person wearing the product. */
export function dress(canvas, own, product, hex, { width = 0, length = 0 } = {}) {
  const { w, h, n, rgb, luma, person, head, skin, cloth, along, run, off, arm, hand, arms, neck, sw, torso, down, across, spot, waist, upper, sleeves } = own;
  const cut = cutOf(product), collared = own.stand > 0.0012;
  // Their sleeve is kept when it is about as long as the new one; else it is trimmed or lengthened.
  const trim = sleeves.map((r) => r > cut.sleeve + 0.35), add = sleeves.map((r) => r < cut.sleeve - 0.3);
  const ends = sleeves.map((_, k) => trim[k] || add[k]), reach = sleeves.map(() => cut.sleeve);

  // ---- Where the new top goes. from: 1 their top, 2 bare arm, 3 bare neck or body, 4 added length or width
  const alpha = new Float32Array(n), from = new Uint8Array(n);
  let waistSum = 0, waistN = 0;
  for (let x = 0; x < w; x++) { const y = Math.round(waist[x]); if (y < h && Math.abs(across(x, y)) < sw * 0.35) { waistSum += down(x, y); waistN++; } }
  const ownHem = waistN ? waistSum / waistN : torso * 1.06;
  const wanted = torso * cut.hem - ownHem;
  const extra = (wanted > torso * 0.07 ? Math.min(wanted, cut.hem > 1.2 ? wanted : torso * 0.12) : 0) + length * torso;

  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (person[i] < 0.05 && cloth[i] < 0.05) continue;
    const a = across(x, y), d = down(x, y), k = arm[i] - 1;
    const within = k >= 0 ? smooth(0.025, -0.025, along[i] - cut.sleeve) : 1, sleeve = k >= 0 && trim[k] ? within : 1;
    // With their longer sleeves trimmed, loose cloth beside the arm goes too.
    const stray = k < 0 && d > sw * 0.3 && arms.some((m, q) => trim[q] && m.side * (a - m.edge) > sw * 0.13);
    const c = stray ? 0 : smooth(0.18, 0.55, cloth[i]) * (1 - smooth(0.45, 0.75, skin[i] + head[i])) * upper[i] * sleeve;
    let v = c, f = 1;
    const bare = smooth(0.35, 0.65, skin[i]) * (1 - smooth(0.3, 0.6, head[i]));
    if (bare > 0) {
      let b = 0;
      if (k >= 0) { if (!hand[i] && add[k]) b = bare * within * smooth(-0.32, -0.12, d / sw); } else if (d > -sw * 0.3 && !hand[i] && y < waist[x] && !(collared && cut.collar && d < sw * 0.35)) {
        // Skin that shows under the new neckline.
        const q = clamp((a - neck.a) / (neck.w * 1.12), -1, 1);
        const line = sw * (-0.26 + 0.25 * Math.sqrt(1 - q * q));
        b = bare * smooth(-1.5, 1.5, d - line);
      }
      if (b > c) f = k >= 0 ? 2 : 3;
      v = Math.min(1, b + c);
    }
    alpha[i] = v; if (v > 0.02) from[i] = f;
  }

  // Sleeves are roomier than the bare arm they cover, most of all where they leave the old sleeve.
  if (from.includes(2)) {
    const most = sw * 0.04;
    const d2 = distance((i) => from[i] === 2 && alpha[i] > 0.5, w, h);
    for (let i = 0; i < n; i++) {
      if (from[i] === 1 || d2[i] > most + 1 || d2[i] === 0) continue;
      const k = arm[i] - 1;
      if (head[i] > 0.4 || hand[i] || (k >= 0 && along[i] > cut.sleeve)) continue;
      if (k < 0 && skin[i] > 0.4) continue;
      const own2 = k >= 0 ? sleeves[k] : 0, room = k < 0 ? sw * 0.03 : most * lerp(1, 0.3, clamp((along[i] - own2) / Math.max(0.3, cut.sleeve - own2)));
      const v = smooth(room + 0.8, room - 0.8, d2[i]);
      if (v > alpha[i]) { alpha[i] = v; from[i] = 2; }
    }
  }

  // Longer than their own top: carry it straight on down.
  if (extra > 2) {
    let l = 1e9, r = -1e9;
    for (let x = 0; x < w; x++) for (let up = 4; up < torso * 0.05; up += 3) {
      const y = Math.round(waist[x] - up), i = y * w + x;
      if (y > 0 && y < h && from[i] === 1 && arm[i] === 0 && alpha[i] > 0.6 && Math.abs(across(x, y)) < sw * 0.66) { l = Math.min(l, x); r = Math.max(r, x); }
    }
    for (let x = Math.max(0, Math.floor(l) - 3); x <= Math.min(w - 1, r + 3); x++) {
      const q = clamp((x - l) / Math.max(1, r - l)) * 2 - 1;
      // Shirt tails curve up at the sides.
      const end = waist[x] + extra - (product.type === 'shirt' ? q ** 4 * torso * 0.07 : 0);
      for (let y = Math.max(0, Math.round(waist[x]) - 2); y < Math.min(h, end + 2); y++) {
        const i = y * w + x;
        if (alpha[i] > 0.98) continue;
        const free = (1 - smooth(0.4, 0.65, skin[i])) * (arm[i] && from[i] === 1 ? 0 : 1);
        const v = smooth(-1.5, 1.5, x - l) * smooth(-1.5, 1.5, r - x) * smooth(1.2, -1.2, y - end) * free;
        if (v > alpha[i]) { alpha[i] = v; from[i] = 4; }
      }
    }
  }
  // Looser than their own top: let it stand off the body, more towards the hem.
  const grow = (cut.loose + width) * sw;
  if (grow > 1) {
    const solid = distance((i) => alpha[i] > 0.5 && arm[i] === 0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!solid[i] || solid[i] > grow + 2 || skin[i] > 0.4 || head[i] > 0.3) continue;
      const d = down(x, y), g = grow * smooth(0.12, 0.75, d / torso);
      if (y > waist[x] + extra) continue;
      const v = smooth(g + 1, g - 1, solid[i]);
      if (v > alpha[i]) { alpha[i] = v; from[i] = 4; }
    }
  }
  alpha.set(close(alpha, w, h, 2));
  // Even out the step where a longer sleeve leaves the old one.
  if (add.some(Boolean)) {
    const q = Math.max(2, Math.round(sw * 0.035)), soft = blur(blur(alpha, w, h, q), w, h, q);
    for (let i = 0; i < n; i++) {
      const k = arm[i] - 1;
      if (k < 0 || !add[k] || head[i] > 0.3) continue;
      const f = smooth(0.4, 0.15, Math.abs(along[i] - sleeves[k] - 0.05));
      if (f > 0) { alpha[i] = lerp(alpha[i], smooth(0.4, 0.5, soft[i]), f); if (!from[i] && alpha[i] > 0.02) from[i] = 2; }
    }
  }
  for (let i = 0; i < n; i++) if (!from[i] && alpha[i] > 0.02) from[i] = 4;
  // One pixel past the outline, to cover the rim of the old colour.
  const tidy = alpha.slice();
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (tidy[i] > 0.95) continue;
    const m = Math.max(tidy[i - 1], tidy[i + 1], tidy[i - w], tidy[i + w]);
    if (m > tidy[i]) { alpha[i] = lerp(tidy[i], m, skin[i] + head[i] > 0.4 ? 0.45 : 0.8); if (!from[i]) from[i] = 4; }
  }

  // ---- Light and folds, taken from the photo.
  let plainness = 0; // 1 = a print hid the folds, so soft ones are drawn
  const shade = new Float32Array(n).fill(1), sure = new Float32Array(n);
  [1, 2, 3].forEach((f) => {
    const inside = new Float32Array(n);
    let size = 0;
    const f1 = f === 1;
    for (let i = 0; i < n; i++) if (from[i] === f && (f1 ? cloth[i] > 0.75 : skin[i] > 0.7)) { inside[i] = 1; size++; }
    if (size < 30) return;
    const pick = (i) => inside[i];
    const typical = quantile(luma, pick, f1 ? 0.6 : 0.5);
    const murk = f1 ? smooth(0.32, 0.1, typical) : 0; // how dark their own top is
    const fine = murk > 0 ? blurInside(luma, inside, w, h, Math.max(1, Math.round(sw * 0.011 * murk))).value : luma; // dark cloth is noisy
    const base = blurInside(fine, inside, w, h, Math.max(3, Math.round(sw * 0.07))).value;
    const e = 0.035 + murk * 0.06;
    // Wording, stripes and prints on the old top are not folds: ignore pixels of another colour.
    const tint = rgb.map((c) => quantile(c, pick, 0.5));
    const fold = new Float32Array(n);
    let sq = 0;
    for (let i = 0; i < n; i++) {
      if (!inside[i]) continue;
      const sum = rgb[0][i] + rgb[1][i] + rgb[2][i] + 0.12, ts = tint[0] + tint[1] + tint[2] + 0.12;
      const hue = Math.hypot(rgb[0][i] / sum - tint[0] / ts, rgb[1][i] / sum - tint[1] / ts, rgb[2][i] / sum - tint[2] / ts);
      fold[i] = Math.log((fine[i] + e) / (base[i] + e)) * (f1 ? Math.exp(-((hue / 0.07) ** 2)) : 1);
      sq += fold[i] ** 2;
    }
    const spread = Math.sqrt(sq / size);
    const printed = f1 ? smooth(0.16, 0.34, rough(fine, base, inside, e)) : 0;
    if (f1) plainness = printed;
    const broad = printed > 0 ? blurInside(fine, inside, w, h, Math.round(sw * 0.17)).value : base;
    const gain = (1 - printed) * clamp((f1 ? 0.07 : 0.022) / (spread + 1e-4), 0.12, f1 ? 1.7 : 0.8);
    for (let i = 0; i < n; i++) {
      if (!inside[i]) continue;
      const wide = clamp(Math.log((lerp(base[i], broad[i], printed) + e) / (typical + e)) * (f1 ? 0.55 : 0.5), -0.38, 0.12);
      shade[i] = Math.exp(wide + 0.3 * Math.tanh((fold[i] * gain) / 0.3));
      sure[i] = 1;
    }
  });
  // Added length mirrors the cloth above it, so the folds run on.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (from[i] !== 4 || y <= waist[x]) continue;
    const m = Math.round(2 * waist[x] - y - 5) * w + x;
    if (m > 0 && sure[m] === 1 && from[m] === 1) { shade[i] = lerp(1, shade[m], 0.75) * 0.98; sure[i] = 0.9; }
  }
  // Fill what is left from its surroundings and hide the joins.
  const near = blurInside(shade, sure, w, h, Math.max(2, Math.round(sw * 0.02)));
  const far = blurInside(shade, sure, w, h, Math.max(4, Math.round(sw * 0.1)));
  const join = distance((i) => from[i] && ((i % w < w - 1 && from[i + 1] && from[i + 1] !== from[i]) || (i + w < n && from[i + w] && from[i + w] !== from[i])), w, h);
  for (let i = 0; i < n; i++) {
    if (!from[i]) continue;
    const soft = near.weight[i] > 0.02 ? near.value[i] : far.weight[i] > 1e-3 ? far.value[i] : 1;
    shade[i] = sure[i] ? lerp(soft, shade[i], smooth(1, sw * 0.07, join[i])) : soft;
  }

  // ---- Shape of the body, for rounding and for wrapping a print around it.
  const rim = distance((i) => alpha[i] < 0.5, w, h);
  const sleeved = from.includes(2);
  const armRim = sleeved ? distance((i) => from[i] === 1 && !arm[i], w, h) : null, armNear = sleeved ? distance((i) => from[i] === 2 && skin[i] > 0.5, w, h) : null;
  const left = new Float32Array(h).fill(NaN), right = new Float32Array(h).fill(NaN);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (alpha[i] > 0.5 && !arm[i]) { const a = across(x, y); if (!(left[y] <= a)) left[y] = a; if (!(right[y] >= a)) right[y] = a; }
  }
  for (let y = 0; y < h; y++) {
    left[y] = clamp(Number.isNaN(left[y]) ? -sw * 0.5 : left[y], -sw * 0.85, -sw * 0.35);
    right[y] = clamp(Number.isNaN(right[y]) ? sw * 0.5 : right[y], sw * 0.35, sw * 0.85);
  }
  const L = blur(left, 1, h, Math.round(sw * 0.15)), R = blur(right, 1, h, Math.round(sw * 0.15));

  // ---- Tailoring: collar, button band and stitching, drawn as light and dark.
  const sheet = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ink = sheet(), g = ink.getContext('2d', { willReadFrequently: true });
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, w, h);
  g.lineJoin = g.lineCap = 'round';
  const path = (c, pts) => { c.beginPath(); pts.forEach((p, i) => { const q = spot(p[0], p[1]); if (!i) c.moveTo(q.x, q.y); else if (p.length > 2) { const m = spot(p[2], p[3]); c.quadraticCurveTo(m.x, m.y, q.x, q.y); } else c.lineTo(q.x, q.y); }); };
  const buttons = [];
  let flap = null;
  if (cut.collar && !collared) { // their own collar and buttons are better than drawn ones
    const a0 = neck.a, nw = neck.w;
    // The two sides meet just over the neckline of what they wear.
    let shut = -sw * 0.22;
    for (let d = -sw * 0.34; d < sw * 0.1; d += 1) { const q = spot(a0, d), i = Math.round(q.y) * w + Math.round(q.x); if (i >= 0 && alpha[i] > 0.5) { shut = d; break; } }
    shut = clamp(shut + sw * 0.03, -sw * 0.2, sw * 0.1);
    const bottom = ownHem + extra;
    const middle = (d) => lerp(a0, 0, smooth(0, torso * 0.8, d));
    const band = sw * 0.042;
    const line = (dx) => Array.from({ length: 24 }, (_, i) => { const d = lerp(shut, bottom, i / 23); return [middle(d) + dx, d]; });
    // soft shadow beside the band, then its two edges
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = sw * 0.035; g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = Math.max(1, sw * 0.008);
    path(g, line(band)); g.stroke(); g.restore();
    g.strokeStyle = 'rgba(70,70,70,.3)'; g.lineWidth = Math.max(0.8, sw * 0.004);
    path(g, line(-band)); g.stroke();
    g.setLineDash([sw * 0.012, sw * 0.009]); g.strokeStyle = 'rgba(80,80,80,.3)';
    path(g, line(band * 0.78)); g.stroke(); path(g, line(-band * 0.78)); g.stroke(); g.setLineDash([]);
    for (let d = shut + sw * 0.12; d < bottom - sw * 0.12; d += sw * 0.2) buttons.push(spot(middle(d), d));

    const crown = Math.min(-sw * 0.24, shut - sw * 0.17), tip = [sw * 0.115, shut + sw * 0.155];
    const leaf = (s) => [
      [a0 + s * nw * 1.02, crown],
      [a0 + s * sw * 0.004, shut, a0 + s * nw * 0.88, lerp(crown, shut, 0.7)],
      [a0 + s * tip[0], tip[1]],
      [a0 + s * nw * 1.34, lerp(crown, shut, 0.62), a0 + s * sw * 0.2, shut + sw * 0.05],
      [a0 + s * nw * 1.02, crown, a0 + s * nw * 1.2, crown + sw * 0.03]
    ];
    flap = sheet();
    const fg = flap.getContext('2d', { willReadFrequently: true });
    [-1, 1].forEach((s) => {
      g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = sw * 0.045; g.shadowOffsetY = sw * 0.018;
      g.fillStyle = 'rgb(134,134,134)'; path(g, leaf(s)); g.fill(); g.restore();
      const top = spot(a0 + s * nw, crown), end = spot(a0 + s * tip[0], tip[1]);
      const grad = g.createLinearGradient(top.x, top.y, end.x, end.y);
      grad.addColorStop(0, 'rgb(108,108,108)'); grad.addColorStop(0.4, 'rgb(131,131,131)'); grad.addColorStop(1, 'rgb(136,136,136)');
      g.fillStyle = grad; path(g, leaf(s)); g.fill();
      g.strokeStyle = 'rgba(40,40,40,.4)'; g.lineWidth = Math.max(0.8, sw * 0.005); g.stroke();
      // stitching just inside the edge
      g.save(); g.clip(); g.setLineDash([sw * 0.011, sw * 0.008]); g.strokeStyle = 'rgba(80,80,80,.35)'; g.lineWidth = Math.max(0.7, sw * 0.0035);
      path(g, leaf(s).map((p) => p.map((v, q) => (q % 2 ? v - sw * 0.016 : v - s * sw * 0.005)))); g.stroke(); g.restore();
      fg.fillStyle = '#fff'; path(fg, leaf(s)); fg.fill();
    });
  }
  const inkPx = g.getImageData(0, 0, w, h).data;
  const flapPx = flap?.getContext('2d').getImageData(0, 0, w, h).data;

  // A ribbed band follows the real neckline.
  let throat = null;
  if (!cut.collar && !collared) throat = distance((i) => {
    const x = i % w, y = (i - x) / w, d = down(x, y);
    return alpha[i] < 0.4 && person[i] > 0.5 && skin[i] + head[i] > 0.5 && Math.abs(across(x, y) - neck.a) < neck.w * 1.5 && d < sw * 0.35 && d > -sw * 0.6;
  }, w, h);

  // ---- Print, as a small tile.
  const print = printTexture(product.style, hex);
  let tile = null, tw = 0, th = 0, ku = 1, kv = 1;
  if (print) {
    const kind = ['check', 'stripe', 'floral', 'dot'].find((k) => product.style.includes(k));
    const size = sw * { check: 0.24, stripe: 0.115, floral: 0.27, dot: 0.1 }[kind];
    tw = th = Math.max(8, Math.min(256, Math.round(size * 1.5)));
    let src = print.image;
    for (let s = 128; s > tw * 1.4; s /= 2) { const c = document.createElement('canvas'); c.width = c.height = s; c.getContext('2d').drawImage(src, 0, 0, s, s); src = c; }
    const c = document.createElement('canvas'); c.width = tw; c.height = th;
    const t = c.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(src, 0, 0, tw, th);
    tile = t.getImageData(0, 0, tw, th).data; ku = kv = tw / size;
  }

  // ---- Put it together.
  const plain = hexRgb(hex), colour = [0, 0, 0];
  const out = document.createElement('canvas');
  out.width = canvas.width; out.height = canvas.height;
  const o = out.getContext('2d');
  o.drawImage(canvas, 0, 0);
  const img = o.getImageData(own.x0, own.y0, w, h), px = img.data;
  // Below the hem and the sleeve ends the cloth throws a thin shadow.
  const cast = blur(alpha, w, h, Math.max(1, Math.round(sw * 0.018))), drop = Math.round(sw * 0.02) * w;
  const round = sw * 0.11;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, q = i * 4;
    let a = alpha[i];
    const lapel = flapPx ? (flapPx[q + 3] / 255) * (1 - smooth(0.35, 0.65, head[i])) * (hand[i] && skin[i] > 0.5 ? 0 : 1) * smooth(0.15, 0.5, Math.max(person[i], alpha[i])) : 0;
    if (lapel > a) a = lapel;
    if (a < 0.995 && i >= drop && from[i] !== 1 && person[i] > 0.4 && (ends[arm[i] - 1] || extra > 2)) {
      const s = 1 - 0.34 * cast[i - drop] * person[i] * (head[i] > 0.4 ? 0 : 1);
      px[q] *= s; px[q + 1] *= s; px[q + 2] *= s;
    }
    if (a < 0.004) continue;
    const d = down(x, y), ac = across(x, y), limb = arm[i] && !lapel;
    let s = lerp(shade[i] || 1, 1, lapel * 0.75);

    if (plainness && from[i] === 1 && !lapel) {
      const u = ac / sw, v = d / sw, way = Math.sign(u - neck.a / sw) * (0.6 - v * 0.5);
      const f = Math.sin(u * 21 + v * 13 * way + Math.sin(v * 5 + u * 3) * 1.6) * 0.5 + Math.sin(u * 9 - v * 8 + Math.sin(u * 6) * 1.2) * 0.5;
      s *= 1 - plainness * (0.04 + 0.11 * f * smooth(0.1, 0.7, Math.abs(u) + v * 0.35));
    }
    // Round the edges where the photo gives no shading of its own.
    const edge = clamp((from[i] === 2 && armRim ? Math.min(rim[i], armRim[i]) : rim[i]) / round);
    if (armNear && from[i] === 1 && !arm[i]) s *= 1 - 0.34 * Math.exp(-armNear[i] / (sw * 0.03)); // an arm resting on the body
    const turn = from[i] === 1 ? 0.1 + 0.05 * plainness : from[i] === 2 ? 0.3 : 0.2;
    s *= 1 - turn * (1 - lapel) * (1 - Math.sqrt(1 - (1 - edge) ** 2));
    if (from[i] === 2 && limb) { // a few creases across an added sleeve
      const t = along[i], v = off[i] / sw;
      s *= 1 + 0.075 * Math.sin(t * 19 + v * 16 + Math.sin(t * 7) * 2) * smooth(0.02, 0.5, edge) + 0.05 * Math.exp(-(((t - 1) / 0.09) ** 2)) * Math.sin(v * 60 + t * 40);
    }
    if (arm[i] && ends[arm[i] - 1]) {
      const t = (reach[arm[i] - 1] - along[i]) * arms[arm[i] - 1].size[reach[arm[i] - 1] > 1 ? 1 : 0] / sw;
      const cuff = cut.collar && cut.sleeve > 1 ? 0.13 : 0.045;
      s *= 1 - 0.2 * Math.exp(-(((t - cuff) / 0.006) ** 2)) - 0.1 * smooth(0.015, 0, t);
    }
    if (!limb || lapel) s *= lerp(1, inkPx[q] / 128, from[i] === 2 ? 0 : 1);
    if (throat && !limb) {
      const t = throat[i] / sw, wide = cut.rib ? 0.05 : 0.02;
      if (t < 0.09) s *= 1 - 0.2 * Math.exp(-(((t - wide) / 0.005) ** 2)) - 0.12 * smooth(0.012, 0, t) + (cut.rib && t < wide ? 0.02 : 0);
    }
    if (extra > 2 && !limb) { // the new hem's stitching
      const t = (ownHem + extra - d) / sw;
      if (product.type !== 'shirt') s *= 1 - 0.14 * Math.exp(-(((t - 0.05) / 0.005) ** 2));
    }

    let [r, gr, b] = plain;
    if (tile) {
      const bump = (s - 1) * sw * 0.05;
      let u, v;
      if (limb) { u = off[i] + sw; v = run[i] + sw * 2; } else {
        const c0 = (L[y] + R[y]) / 2, half = (R[y] - L[y]) / 2, e = clamp((ac - c0) / (half * 1.06), -0.97, 0.97);
        u = Math.asin(e) * half * 0.82 + c0 * 0.5 + sw * 3; v = d + sw * 3;
        if (lapel > 0.5) { const t = ac < neck.a ? 1 : -1; [u, v] = [u * 0.8 + t * v * 0.6, v * 0.8 - t * u * 0.6 + sw * 6]; }
      }
      u = (((u + bump) * ku) % tw + tw) % tw; v = (((v + bump) * kv) % th + th) % th;
      const u0 = Math.floor(u) % tw, v0 = Math.floor(v) % th, u1 = (u0 + 1) % tw, v1 = (v0 + 1) % th, fu = u - Math.floor(u), fv = v - Math.floor(v);
      for (let c = 0; c < 3; c++) colour[c] = lerp(lerp(tile[(v0 * tw + u0) * 4 + c], tile[(v0 * tw + u1) * 4 + c], fu), lerp(tile[(v1 * tw + u0) * 4 + c], tile[(v1 * tw + u1) * 4 + c], fu), fv) / 255;
      [r, gr, b] = colour;
    }
    // Real cloth is never pure white or pure black, and dark cloth catches light on its folds.
    const weave = (((x * 73 + y * 151) ^ (x * y)) & 7) / 7 - 0.5;
    const lift = 0.022 + Math.max(0, s - 0.9) * 0.1 * (1 - (r * 0.3 + gr * 0.59 + b * 0.11));
    const k = Math.min(s, 1.14) * 0.955 * own.bright * (1 + weave * 0.018);
    px[q] = lerp(px[q], clamp(r * k + lift) * 255, a);
    px[q + 1] = lerp(px[q + 1], clamp(gr * k + lift) * 255, a);
    px[q + 2] = lerp(px[q + 2], clamp(b * k + lift) * 255, a);
  }
  o.putImageData(img, own.x0, own.y0);

  const size = Math.max(1.2, sw * 0.0135);
  buttons.forEach((p) => {
    const i = Math.round(p.y) * w + Math.round(p.x);
    if (!(alpha[i] > 0.9) || from[i] === 2 || (arm[i] && along[i] > 0.9)) return; // an arm is in front
    const x = p.x + own.x0, y = p.y + own.y0, light = plain[0] * 0.3 + plain[1] * 0.59 + plain[2] * 0.11 > 0.6;
    o.save(); o.shadowColor = 'rgba(0,0,0,.45)'; o.shadowBlur = size; o.shadowOffsetY = size * 0.4;
    o.fillStyle = light ? '#e3dfd6' : '#cfc8ba'; o.beginPath(); o.arc(x, y, size, 0, 7); o.fill(); o.restore();
    o.strokeStyle = 'rgba(70,60,50,.45)'; o.lineWidth = size * 0.22; o.beginPath(); o.arc(x, y, size * 0.78, 0, 7); o.stroke();
    o.fillStyle = 'rgba(70,60,50,.7)';
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { o.beginPath(); o.arc(x + a * size * 0.26, y + b * size * 0.26, size * 0.13, 0, 7); o.fill(); });
  });
  return { canvas: out, layered: sleeves.some((r) => r > cut.sleeve + 0.3) };
}
