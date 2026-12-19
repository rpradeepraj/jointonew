import { parseCSV } from '../../product/ecommerce/services/storeSheetService';
import { readStored, writeStored } from '../../../utils/storage';
import { SHOP } from '../config';
import { SAMPLE_PRODUCTS, SAMPLE_LOOKS, SAMPLE_COUPONS } from '../data/sampleCatalog';
import { parseColour } from '../utils/colours';

const CACHE_KEY = 'kvp_shop_cache';

const ALIASES = {
  productname: 'name', title: 'name', saleprice: 'sale_price', offerprice: 'sale_price', mrp: 'price',
  size: 'sizes', colour: 'colours', color: 'colours', colors: 'colours', image: 'images', imageurl: 'images', photo: 'images', photos: 'images',
  desc: 'description', isfeatured: 'featured', category: 'type', productids: 'items', products: 'items',
  minorder: 'min_order', minimumorder: 'min_order', expires: 'expiry', expirydate: 'expiry', qty: 'stock'
};

const headerKey = (h) => {
  const k = h.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return ALIASES[k] || k;
};
const list = (v) => String(v || '').split(/[;,\n]/).map((s) => s.trim()).filter(Boolean);
const links = (v) => String(v || '').split(/[;\n]|,\s+/).map((s) => s.trim()).filter(Boolean); // links may contain commas
const money = (v) => Math.max(0, parseFloat(String(v || '').replace(/[^\d.]/g, '')) || 0);
const yes = (v) => /^(yes|true|1|y)$/i.test(String(v || '').trim());
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function toObjects(rows) {
  if (!rows.length) return [];
  const keys = rows[0].map(headerKey);
  return rows.slice(1)
    .filter((r) => r.some((c) => String(c).trim()))
    .map((r) => Object.fromEntries(keys.map((k, i) => [k, String(r[i] ?? '').trim()])));
}

/** File name → our own photo folder; Google Drive share link → direct image; other links as they are. */
export function imageUrl(raw) {
  const drive = raw.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*?id=)([\w-]+)/);
  if (drive) return `https://lh3.googleusercontent.com/d/${drive[1]}=w1000`;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${import.meta.env.BASE_URL}images/smart-shop/${raw}`;
}

function readType(v) {
  const s = v.toLowerCase().replace(/[^a-z]/g, '');
  if (/shoe|sandal|sneaker|boot|heel|footwear|slipper/.test(s)) return 'shoes';
  if (/tshirt|tee/.test(s)) return 'tshirt';
  if (/shirt|blouse|top/.test(s)) return 'shirt';
  return 'other';
}
function readGender(v) {
  const s = v.toLowerCase();
  if (/^(women|woman|female|ladies|girl|w$|f$)/.test(s)) return 'women';
  if (/^(men|man|male|gents|boy|m$)/.test(s)) return 'men';
  return 'unisex';
}

export function readProducts(rows) {
  const used = new Set();
  return toObjects(rows).filter((r) => r.name && money(r.price) > 0).map((r) => {
    let id = slug(r.id || r.name) || 'item';
    while (used.has(id)) id += '-2';
    used.add(id);
    const price = money(r.price);
    const sale = money(r.sale_price);
    const type = readType(r.type || r.name);
    const colours = list(r.colours).map(parseColour);
    return {
      id, name: r.name, type, gender: readGender(r.gender || ''),
      price: sale && sale < price ? sale : price,
      was: sale && sale < price ? price : 0,
      sizes: list(r.sizes).length ? list(r.sizes) : ['Free size'],
      colours: colours.length ? colours : [{ name: 'As shown', hex: '#8d9094' }],
      // A blank stock cell means "not counted", not "sold out".
      stock: r.stock === '' || r.stock === undefined ? 99 : Math.floor(money(r.stock)),
      images: links(r.images).map(imageUrl),
      description: r.description || '',
      featured: yes(r.featured),
      style: `${r.style || ''} ${r.name}`.toLowerCase()
    };
  });
}

export function readLooks(rows, products) {
  const ids = new Set(products.map((p) => p.id));
  return toObjects(rows).filter((r) => r.name && r.images).map((r, i) => ({
    id: slug(r.id || r.name) || `look-${i}`,
    name: r.name,
    photo: imageUrl(r.images),
    items: String(r.items || '').split(/[;\n]/).map((s) => s.trim()).filter(Boolean).map((entry, n) => {
      const [pid, at] = entry.split('@');
      const [x, y] = (at || '').split(',').map(Number);
      return { productId: slug(pid), x: x >= 0 && x <= 100 ? x : 50, y: y >= 0 && y <= 100 ? y : 30 + n * 25 };
    }).filter((it) => ids.has(it.productId))
  })).filter((l) => l.items.length);
}

export function readCoupons(rows) {
  return toObjects(rows).filter((r) => r.code && money(r.discount) > 0).map((r) => ({
    code: r.code.toUpperCase(),
    percent: r.discount.includes('%') ? Math.min(100, money(r.discount)) : 0,
    amount: r.discount.includes('%') ? 0 : money(r.discount),
    minOrder: money(r.min_order),
    expiry: r.expiry || ''
  }));
}

async function fetchTab(sheetId, tab, mustHave) {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}&t=${Date.now()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Google Sheet answered ${res.status}`);
  const text = await res.text();
  if (/^\s*<(!doctype|html)/i.test(text)) throw new Error('The sheet is not shared with "Anyone with the link"');
  const rows = parseCSV(text);
  // Google quietly returns the first tab when a tab name is missing, so check the headings.
  const heads = (rows[0] || []).map(headerKey);
  if (!mustHave.every((h) => heads.includes(h))) throw new Error(`The "${tab}" tab needs these columns: ${mustHave.join(', ')}`);
  return rows;
}

function build({ products, looks, coupons }) {
  const list_ = readProducts(products);
  return { products: list_, looks: readLooks(looks, list_), coupons: readCoupons(coupons) };
}

/** → { products, looks, coupons, source: 'sample' | 'sheet' | 'saved' } */
export async function loadShop() {
  if (!SHOP.spreadsheetId) {
    return { ...build({ products: SAMPLE_PRODUCTS, looks: SAMPLE_LOOKS, coupons: SAMPLE_COUPONS }), source: 'sample' };
  }
  try {
    const id = SHOP.spreadsheetId;
    const [products, looks, coupons] = await Promise.all([
      fetchTab(id, SHOP.tabs.products, ['name', 'price', 'type']),
      fetchTab(id, SHOP.tabs.looks, ['name', 'images', 'items']).catch(() => []),
      fetchTab(id, SHOP.tabs.coupons, ['code', 'discount']).catch(() => [])
    ]);
    const raw = { products, looks, coupons };
    const shop = build(raw);
    if (!shop.products.length) throw new Error('The Products tab has no rows with a name and price yet');
    writeStored(CACHE_KEY, { id, raw });
    return { ...shop, source: 'sheet' };
  } catch (err) {
    const saved = readStored(CACHE_KEY, null);
    if (saved?.id === SHOP.spreadsheetId && saved.raw) return { ...build(saved.raw), source: 'saved' };
    throw err;
  }
}
