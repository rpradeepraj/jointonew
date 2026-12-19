import React, { useMemo, useState } from 'react';
import SafeImage from '../../../components/SafeImage';
import { TYPES } from '../config';
import { EMPTY_FILTERS, browse } from '../utils/catalog';
import { rupees } from '../utils/pricing';
import Icon from './Icon';
import { Price } from './Bits';

const Chips = ({ label, value, options, onChange }) => (
  <div className="ks-chips" role="group" aria-label={label}>
    {options.map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}
  </div>
);

/** The same shop as a plain page: quicker on slow phones, and fully keyboard friendly. */
export default function ShelfList({ products, looks, term, onTerm, wish, onWish, onPick, onLooks }) {
  const [f, setF] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState('featured');
  const set = (patch) => setF((p) => ({ ...p, ...patch }));
  const shown = useMemo(() => browse(products, f, term, sort), [products, f, term, sort]);
  const inType = products.filter((p) => f.type === 'all' || p.type === f.type);
  const sizes = [...new Set(inType.flatMap((p) => p.sizes))];
  const types = TYPES.filter((t) => products.some((p) => p.type === t.id));
  const top = Math.max(0, ...products.map((p) => p.price));
  const prices = [500, 1000, 1500, 2000, 3000, 5000].filter((n) => n < top);
  const dirty = term || JSON.stringify(f) !== JSON.stringify(EMPTY_FILTERS);

  return (
    <div className="ks-list">
      {looks.length > 0 && !dirty && (
        <button type="button" className="ks-look-banner" onClick={onLooks}>
          <span className="ks-look-strip">{looks.slice(0, 4).map((l) => <SafeImage key={l.id} src={l.photo} alt="" />)}</span>
          <span className="ks-look-words"><strong>Try the look</strong>Whole outfits, added to your bag in one go.</span>
          <Icon name="next" />
        </button>
      )}

      <div className="ks-filters">
        <Chips label="Who it's for" value={f.gender} onChange={(gender) => set({ gender })} options={[['all', 'Everyone'], ['men', 'Men'], ['women', 'Women']]} />
        <Chips label="Type" value={f.type} onChange={(type) => set({ type, size: 'all' })} options={[['all', 'All'], ...types.map((t) => [t.id, t.label])]} />
        <div className="ks-selects">
          <label>Size
            <select value={f.size} onChange={(e) => set({ size: e.target.value })}><option value="all">Any</option>{sizes.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <label>Price
            <select value={f.maxPrice} onChange={(e) => set({ maxPrice: +e.target.value })}><option value={0}>Any</option>{prices.map((n) => <option key={n} value={n}>Up to {rupees(n)}</option>)}</select>
          </label>
          <label>Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="offer">Biggest offer</option>
            </select>
          </label>
          <label className="ks-tick"><input type="checkbox" checked={f.sale} onChange={(e) => set({ sale: e.target.checked })} /> On offer</label>
          <label className="ks-tick"><input type="checkbox" checked={f.inStock} onChange={(e) => set({ inStock: e.target.checked })} /> In stock</label>
        </div>
      </div>

      <p className="ks-count" aria-live="polite">
        {shown.length} {shown.length === 1 ? 'item' : 'items'}{term && ` for “${term}”`}
        {dirty && <button type="button" className="ks-link" onClick={() => { setF(EMPTY_FILTERS); onTerm(''); }}>Clear filters</button>}
      </p>

      {shown.length ? (
        <ul className="ks-grid">
          {shown.map((p, i) => (
            <li key={p.id} className={p.stock <= 0 ? 'is-out' : ''} style={{ '--i': i % 8 }}>
              <button type="button" className="ks-card" onClick={() => onPick(p)}>
                <span className="ks-card-photo">
                  <SafeImage src={p.images[0]} alt="" loading="lazy" />
                  {p.stock <= 0 ? <em>Sold out</em> : p.stock <= 5 && <em>Only {p.stock} left</em>}
                </span>
                <span className="ks-card-name">{p.name}</span>
                <Price product={p} />
              </button>
              <button type="button" className={`ks-icon ks-wish ${wish.includes(p.id) ? 'on' : ''}`} onClick={() => onWish(p.id)} aria-pressed={wish.includes(p.id)} aria-label={`Save ${p.name} to wishlist`}>
                <Icon name="heart" size={18} fill={wish.includes(p.id) ? 'currentColor' : 'none'} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="ks-empty"><p>Nothing on the shelves matches that.</p><button type="button" className="ks-btn" onClick={() => { setF(EMPTY_FILTERS); onTerm(''); }}>Show everything</button></div>
      )}
    </div>
  );
}
