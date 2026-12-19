import * as THREE from 'three';

const cache = new Map();

function canvasTexture(key, w, h, draw, repeat) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  cache.set(key, t);
  return t;
}

const light = (hex) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.22; };

/** Fabric print drawn over the chosen colour. Returns null for plain cloth. */
export function printTexture(style, hex) {
  const kind = ['check', 'stripe', 'floral', 'dot'].find((k) => style.includes(k));
  if (!kind) return null;
  const ink = light(hex) ? 'rgba(20,24,40,' : 'rgba(255,255,255,';
  return canvasTexture(`${kind}${hex}`, 256, 256, (g) => {
    g.fillStyle = hex; g.fillRect(0, 0, 256, 256);
    if (kind === 'check') {
      g.fillStyle = `${ink}.3)`;
      g.fillRect(0, 0, 128, 256); g.fillRect(0, 0, 256, 128);
      g.fillStyle = `${ink}.18)`; g.fillRect(60, 0, 8, 256); g.fillRect(0, 60, 256, 8);
    } else if (kind === 'stripe') {
      g.fillStyle = `${ink}.62)`; g.fillRect(0, 0, 256, 100);
    } else if (kind === 'dot') {
      g.fillStyle = `${ink}.75)`;
      [[64, 64], [192, 192]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); });
    } else {
      [['#fff', 60, 60], ['#e0447a', 180, 90], ['#2c9a8f', 110, 190], ['#f3c14b', 215, 215]].forEach(([c, x, y], n) => {
        g.fillStyle = c;
        for (let i = 0; i < 5; i++) { const a = i * 1.257 + n; g.beginPath(); g.arc(x + Math.cos(a) * 22, y + Math.sin(a) * 22, 17, 0, 7); g.fill(); }
        g.fillStyle = '#f6e9c8'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill();
      });
    }
  }, kind === 'stripe' ? [1, 14] : kind === 'check' ? [5, 5] : kind === 'dot' ? [10, 9] : [4, 4]);
}

export function floorTexture() {
  return canvasTexture('floor', 1024, 1024, (g) => {
    const tones = ['#a5763f', '#9b6d39', '#ad7f48', '#946734', '#a17240'];
    for (let r = 0; r < 8; r++) {
      let x = -((r * 173) % 340);
      for (let i = 0; x < 1024; i++) {
        const w = 300 + ((r * 7 + i * 13) % 5) * 34;
        g.fillStyle = tones[(r * 3 + i * 2) % 5]; g.fillRect(x, r * 128, w - 2, 126);
        g.strokeStyle = 'rgba(60,32,10,.13)';
        for (let k = 0; k < 7; k++) { const y = r * 128 + 12 + k * 17; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 0.3, y + 7, x + w * 0.6, y - 7, x + w, y); g.stroke(); }
        x += w;
      }
    }
  }, [4, 18]);
}

/** Soft round shadow / light pool. */
export function glowTexture() {
  return canvasTexture('glow', 128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
}

/** Lettering for signs. `lines` = [[text, size px, colour, weight, font?]]. */
export function signTexture(key, w, h, bg, lines) {
  return canvasTexture(`sign:${key}`, w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const total = lines.reduce((n, l) => n + l[1] * 1.25, 0);
    let y = (h - total) / 2;
    lines.forEach(([text, size, colour, weight, font]) => {
      let s = size;
      const set = () => { g.font = `${weight || 600} ${s}px ${font || "'Inter', system-ui, sans-serif"}`; };
      set();
      while (g.measureText(text).width > w * 0.92 && s > 10) { s -= 2; set(); }
      g.fillStyle = colour;
      g.fillText(text, w / 2, y + size * 0.62);
      y += size * 1.25;
    });
  });
}

const photos = new Map();
/** Loads a photo, shrunk for the GPU. Resolves null when it can't be used. */
export function photoTexture(src) {
  if (!src) return Promise.resolve(null);
  if (!photos.has(src)) {
    photos.set(src, new Promise((done) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const c = document.createElement('canvas');
        const k = Math.min(1, 480 / img.width);
        c.width = img.width * k; c.height = img.height * k;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        done(t);
      };
      img.onerror = () => done(null);
      img.src = src;
    }));
  }
  return photos.get(src);
}
