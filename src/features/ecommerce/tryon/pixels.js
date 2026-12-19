// Small image-processing helpers on flat Float32Arrays (row by row, top left first).

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

/** Mean over a (2r+1) square, edges clamped. */
export function blur(src, w, h, r) {
  const mid = new Float32Array(src.length), out = new Float32Array(src.length);
  const pass = (from, to, n, lines, step, jump) => {
    for (let l = 0; l < lines; l++) {
      const o = l * jump;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += from[o + clamp(i, 0, n - 1) * step];
      for (let i = 0; i < n; i++) {
        to[o + i * step] = sum / (2 * r + 1);
        sum += from[o + Math.min(n - 1, i + r + 1) * step] - from[o + Math.max(0, i - r) * step];
      }
    }
  };
  pass(src, mid, w, h, 1, w);
  pass(mid, out, h, w, w, 1);
  return out;
}

/** Blur that only looks at pixels with weight, so nothing leaks in from outside. Two passes look smoother. */
export function blurInside(src, weight, w, h, r) {
  const n = src.length;
  let v = new Float32Array(n), k = weight;
  for (let i = 0; i < n; i++) v[i] = src[i] * weight[i];
  v = blur(blur(v, w, h, r), w, h, r); k = blur(blur(k, w, h, r), w, h, r);
  for (let i = 0; i < n; i++) v[i] = k[i] > 1e-4 ? v[i] / k[i] : 0;
  return { value: v, weight: k };
}

/** Distance in pixels to the nearest pixel where inside(i) is true. */
export function distance(inside, w, h) {
  const d = new Float32Array(w * h), D = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = inside(i) ? 0 : 1e6;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (x) d[i] = Math.min(d[i], d[i - 1] + 1);
    if (y) { d[i] = Math.min(d[i], d[i - w] + 1); if (x) d[i] = Math.min(d[i], d[i - w - 1] + D); if (x < w - 1) d[i] = Math.min(d[i], d[i - w + 1] + D); }
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    if (x < w - 1) d[i] = Math.min(d[i], d[i + 1] + 1);
    if (y < h - 1) { d[i] = Math.min(d[i], d[i + w] + 1); if (x) d[i] = Math.min(d[i], d[i + w - 1] + D); if (x < w - 1) d[i] = Math.min(d[i], d[i + w + 1] + D); }
  }
  return d;
}

export function resize(src, w, h, W, H) {
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const v = clamp(((y + 0.5) * h) / H - 0.5, 0, h - 1), y0 = Math.floor(v), y1 = Math.min(h - 1, y0 + 1), fy = v - y0;
    for (let x = 0; x < W; x++) {
      const u = clamp(((x + 0.5) * w) / W - 0.5, 0, w - 1), x0 = Math.floor(u), x1 = Math.min(w - 1, x0 + 1), fx = u - x0;
      out[y * W + x] = lerp(lerp(src[y0 * w + x0], src[y0 * w + x1], fx), lerp(src[y1 * w + x0], src[y1 * w + x1], fx), fy);
    }
  }
  return out;
}

/**
 * Sharpens coarse masks so their edges follow the edges of the photo
 * (guided filter with a colour guide, solved on a smaller copy).
 */
export function sharpen(masks, rgb, w, h, r, eps = 6e-4) {
  const s = Math.max(1, Math.round(Math.max(w, h) / 420));
  const sw = Math.round(w / s), sh = Math.round(h / s), n = sw * sh, rs = Math.max(2, Math.round(r / s));
  const I = rgb.map((c) => resize(s > 1 ? blur(c, w, h, s >> 1) : c, w, h, sw, sh));
  const mean = I.map((c) => blur(c, sw, sh, rs));
  const times = (a, b) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] * b[i]; return blur(o, sw, sh, rs); };
  const cov = [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2]].map(([a, b]) => {
    const m = times(I[a], I[b]);
    for (let i = 0; i < n; i++) m[i] += (a === b ? eps : 0) - mean[a][i] * mean[b][i];
    return m;
  });
  return masks.map((mask) => {
    const p = resize(mask, w, h, sw, sh), mp = blur(p, sw, sh, rs);
    const c = I.map((ch, k) => { const m = times(ch, p); for (let i = 0; i < n; i++) m[i] -= mean[k][i] * mp[i]; return m; });
    const A = [0, 1, 2].map(() => new Float32Array(n)), B = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const [rr, rg, rb, gg, gb, bb] = cov.map((m) => m[i]);
      const i0 = gg * bb - gb * gb, i1 = gb * rb - rg * bb, i2 = rg * gb - gg * rb;
      const det = rr * i0 + rg * i1 + rb * i2 || 1e-12;
      const x = c[0][i], y = c[1][i], z = c[2][i];
      const a0 = (i0 * x + i1 * y + i2 * z) / det;
      const a1 = (i1 * x + (rr * bb - rb * rb) * y + (rg * rb - rr * gb) * z) / det;
      const a2 = (i2 * x + (rg * rb - rr * gb) * y + (rr * gg - rg * rg) * z) / det;
      A[0][i] = a0; A[1][i] = a1; A[2][i] = a2;
      B[i] = mp[i] - a0 * mean[0][i] - a1 * mean[1][i] - a2 * mean[2][i];
    }
    const up = (m) => resize(blur(m, sw, sh, rs), sw, sh, w, h);
    const [a0, a1, a2, b] = [...A, B].map(up);
    const out = new Float32Array(w * h);
    for (let i = 0; i < out.length; i++) out[i] = clamp(a0[i] * rgb[0][i] + a1[i] * rgb[1][i] + a2[i] * rgb[2][i] + b[i]);
    return out;
  });
}

/** The value below which `q` (0–1) of the chosen pixels fall. */
export function quantile(src, pick, q) {
  const v = [];
  const step = Math.max(1, Math.floor(src.length / 60000));
  for (let i = 0; i < src.length; i += step) if (pick(i)) v.push(src[i]);
  if (!v.length) return null;
  v.sort((a, b) => a - b);
  return v[Math.min(v.length - 1, Math.floor(v.length * q))];
}
