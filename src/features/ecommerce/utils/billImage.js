import { SHOP } from '../config';
import { rupees } from './pricing';

const W = 900, PAD = 56;
const SANS = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
const DISPLAY = "'Bodoni Moda', 'Times New Roman', serif";
const INK = '#1d2b24', SOFT = '#5a6860', GREEN = '#24483b';

function photo(src) {
  return new Promise((done) => {
    if (!src) { done(null); return; }
    const img = new Image();
    const t = setTimeout(() => done(null), 4000); // never hold up the bill for a slow photo
    img.crossOrigin = 'anonymous';
    img.onload = () => { clearTimeout(t); done(img); };
    img.onerror = () => { clearTimeout(t); done(null); };
    img.src = src;
  });
}

/** Breaks text into lines that fit, splitting very long words too. */
function wrap(g, text, width) {
  const out = [];
  let line = '';
  const push = (word) => {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width <= width) { line = next; return; }
    if (line) { out.push(line); line = ''; }
    let w = word;
    while (g.measureText(w).width > width) {
      let n = w.length;
      while (n > 1 && g.measureText(w.slice(0, n)).width > width) n--;
      out.push(w.slice(0, n));
      w = w.slice(n);
    }
    line = w;
  };
  String(text).split(/\s+/).filter(Boolean).forEach(push);
  if (line) out.push(line);
  return out;
}

/** Draws the whole order as one PNG picture. → Blob */
export async function drawBill({ lines, sum, customer, number, date }) {
  const pics = await Promise.all(lines.map((l) => photo(l.product.images[0])));
  await document.fonts?.load(`600 60px ${DISPLAY}`).catch(() => {});

  // Run once to measure the height, then again to draw.
  const paint = (g) => {
    const text = (s, x, y, size, { weight = 400, colour = INK, align = 'left', font = SANS } = {}) => {
      g.font = `${weight} ${size}px ${font}`; g.fillStyle = colour; g.textAlign = align; g.fillText(s, x, y);
    };
    const rule = (y) => { g.strokeStyle = '#c9c2ae'; g.lineWidth = 2; g.setLineDash([9, 8]); g.beginPath(); g.moveTo(PAD, y); g.lineTo(W - PAD, y); g.stroke(); g.setLineDash([]); };
    const R = W - PAD;

    g.fillStyle = GREEN; g.fillRect(0, 0, W, 178);
    text(SHOP.name, W / 2, 92, 66, { weight: 600, colour: '#ffe7b4', align: 'center', font: DISPLAY });
    text('Order bill', W / 2, 142, 28, { weight: 500, colour: '#dfe9e2', align: 'center' });

    let y = 232;
    text(number, PAD, y, 28, { weight: 700 });
    text(date, R, y, 26, { colour: SOFT, align: 'right' });
    y += 34; rule(y); y += 30;

    lines.forEach((l, i) => {
      const img = pics[i], w = 104, h = 130;
      g.fillStyle = '#e9e3d3'; g.fillRect(PAD, y, w, h);
      if (img) {
        const k = Math.max(w / img.width, h / img.height);
        g.drawImage(img, (img.width - w / k) / 2, (img.height - h / k) / 2, w / k, h / k, PAD, y, w, h);
      }
      const x = PAD + w + 26;
      text(rupees(l.product.price * l.qty), R, y + 34, 32, { weight: 700, align: 'right' });
      g.font = `600 32px ${SANS}`;
      let ty = y + 34;
      wrap(g, l.product.name, R - x - 170).forEach((s) => { text(s, x, ty, 32, { weight: 600 }); ty += 40; });
      g.font = `400 27px ${SANS}`;
      wrap(g, `Size ${l.size}, ${l.colour}`, R - x).forEach((s) => { text(s, x, ty, 27, { colour: SOFT }); ty += 36; });
      text(`${l.qty} × ${rupees(l.product.price)}`, x, ty, 27, { colour: SOFT });
      y = Math.max(y + h, ty + 10) + 26;
    });

    rule(y); y += 50;
    const row = (label, value, o = {}) => { text(label, PAD, y, o.size || 29, { colour: SOFT, ...o }); text(value, R, y, o.size || 29, { ...o, align: 'right' }); y += (o.size || 29) + 18; };
    row(`Subtotal (${sum.count} ${sum.count === 1 ? 'item' : 'items'})`, rupees(sum.subtotal));
    if (sum.coupon) row(`Coupon ${sum.coupon.code}`, `−${rupees(sum.discount)}`, { colour: '#1c7a4b', weight: 600 });
    y += 10;
    row('Total', rupees(sum.total), { size: 46, weight: 700, colour: INK });
    text('Delivery charge to be confirmed by the shop', PAD, y - 8, 24, { colour: SOFT });
    y += 24; rule(y); y += 50;

    text('Deliver to', PAD, y, 27, { weight: 700, colour: GREEN }); y += 42;
    const block = (s, o = {}) => { g.font = `${o.weight || 400} 30px ${SANS}`; wrap(g, s, R - PAD).forEach((t) => { text(t, PAD, y, 30, o); y += 41; }); };
    block(customer.name, { weight: 600 });
    block(`+91 ${customer.phone}`);
    block(customer.address);
    block([customer.area, customer.pincode].filter(Boolean).join(' - '));
    if (customer.notes) { y += 10; block(`Note: ${customer.notes}`, { colour: SOFT }); }
    return Math.ceil(y + 34);
  };

  const c = document.createElement('canvas');
  c.width = W; c.height = 10;
  const height = paint(c.getContext('2d'));
  c.height = height;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, W, height);
  paint(g);
  return new Promise((done, fail) => { c.toBlob((b) => (b ? done(b) : fail(new Error('The bill picture could not be made'))), 'image/png'); });
}

export function saveBill(blob, number) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${number}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
