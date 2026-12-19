import { offPercent } from './pricing';

export const EMPTY_FILTERS = { gender: 'all', type: 'all', size: 'all', maxPrice: 0, sale: false, inStock: false };

export const forGender = (p, g) => g === 'all' || p.gender === g || p.gender === 'unisex';

export function searchProducts(products, term) {
  const words = term.toLowerCase().replace(/\bt[-\s]?shirts?\b/g, 'tshirt').split(/\s+/).filter(Boolean);
  if (!words.length) return products;
  return products.filter((p) => {
    const text = `${p.name} ${p.gender} ${p.type === 'tshirt' ? 'tshirt tee' : p.type} ${p.style} ${p.colours.map((c) => c.name).join(' ')}`.toLowerCase();
    const tokens = text.split(/[^a-z0-9]+/);
    // Match word starts, so "men" doesn't also find "women".
    return words.every((w) => tokens.some((t) => t.startsWith(w) || (w.endsWith('s') && w.length > 3 && t === w.slice(0, -1))));
  });
}

const SORTS = {
  featured: (a, b) => b.featured - a.featured,
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
  offer: (a, b) => offPercent(b) - offPercent(a)
};

export function browse(products, f, term, sort) {
  return searchProducts(products, term).filter((p) => forGender(p, f.gender)
    && (f.type === 'all' || p.type === f.type)
    && (f.size === 'all' || p.sizes.includes(f.size))
    && (!f.maxPrice || p.price <= f.maxPrice)
    && (!f.sale || p.was > 0)
    && (!f.inStock || p.stock > 0)).slice().sort(SORTS[sort] || SORTS.featured);
}

export function related(product, products, n = 4) {
  const score = (p) => (p.type === product.type ? 2 : 1) + (forGender(p, product.gender) ? 3 : 0) + (p.stock > 0 ? 1 : 0);
  return products.filter((p) => p.id !== product.id).sort((a, b) => score(b) - score(a)).slice(0, n);
}
