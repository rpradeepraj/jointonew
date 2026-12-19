import React, { useEffect, useRef, useState } from 'react';
import SafeImage from '../../../components/SafeImage';
import { rupees } from '../utils/pricing';
import Icon from './Icon';
import Panel from './Panel';

/** Full outfits: dots on the photo, the pieces beside it, and one button for all of it. */
export default function LooksView({ looks, products, startId, onAdd, onTry, onPick, onClose }) {
  const [at, setAt] = useState(() => Math.max(0, looks.findIndex((l) => l.id === startId)));
  const [active, setActive] = useState(null);
  const [sizes, setSizes] = useState({});
  const [ask, setAsk] = useState(false);
  const swipe = useRef(null);
  const look = looks[at];
  const pieces = look.items.map((it) => ({ ...it, product: products.find((p) => p.id === it.productId) }));
  const buyable = pieces.filter((p) => p.product.stock > 0);
  const go = (d) => { setAt((i) => (i + d + looks.length) % looks.length); setActive(null); setAsk(false); };

  useEffect(() => {
    const key = (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const sizeOf = (p) => sizes[p.id] || (p.sizes.length === 1 ? p.sizes[0] : '');
  const top = pieces.find((p) => p.product.type !== 'shoes')?.product;
  const addAll = () => {
    if (buyable.some((p) => !sizeOf(p.product))) { setAsk(true); return; }
    onAdd(buyable.map((p) => [p.product, sizeOf(p.product), p.product.colours[0].name]));
  };

  return (
    <Panel title="Try the look" onClose={onClose} className="ks-looks">
      <div
        className="ks-look-stage"
        onPointerDown={(e) => { swipe.current = e.clientX; }}
        onPointerUp={(e) => { const d = e.clientX - (swipe.current ?? e.clientX); swipe.current = null; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); }}
      >
        {looks.map((l, i) => {
          let off = i - at;
          if (off > looks.length / 2) off -= looks.length;
          if (off < -looks.length / 2) off += looks.length;
          return (
            <div key={l.id} className={`ks-look ${off === 0 ? 'is-now' : ''}`} style={{ '--off': off, '--far': Math.abs(off) }} aria-hidden={off !== 0}>
              <SafeImage src={l.photo} alt={off === 0 ? `${l.name} outfit` : ''} draggable="false" />
              {off === 0 && pieces.map((p, n) => (
                <button
                  key={p.productId} type="button" className={`ks-dot ${active === p.productId ? 'on' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  onClick={() => setActive(active === p.productId ? null : p.productId)} aria-label={`Show ${p.product.name}`}
                >{n + 1}</button>
              ))}
            </div>
          );
        })}
        {looks.length > 1 && (
          <>
            <button type="button" className="ks-icon ks-look-nav prev" onClick={() => go(-1)} aria-label="Previous look"><Icon name="back" /></button>
            <button type="button" className="ks-icon ks-look-nav next" onClick={() => go(1)} aria-label="Next look"><Icon name="next" /></button>
          </>
        )}
      </div>

      <div className="ks-look-side" key={look.id}>
        <h3>{look.name}</h3>
        <p className="ks-hint">The closest match to each piece from our shelves.</p>
        <ol>
          {pieces.map(({ product, productId }) => (
            <li key={productId} className={active === productId ? 'on' : ''}>
              <button type="button" className="ks-look-item" onClick={() => onPick(product)}>
                <SafeImage src={product.images[0]} alt="" />
                <span><strong>{product.name}</strong>{product.stock > 0 ? rupees(product.price) : 'Sold out'}</span>
              </button>
              {product.stock > 0 && (
                <label>
                  <span className="ks-sr">Size for {product.name}</span>
                  <select value={sizeOf(product)} onChange={(e) => setSizes({ ...sizes, [product.id]: e.target.value })} aria-invalid={ask && !sizeOf(product)}>
                    <option value="" disabled>Size</option>
                    {product.sizes.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
              )}
            </li>
          ))}
        </ol>
        {ask && buyable.some((p) => !sizeOf(p.product)) && <p className="ks-error" role="alert">Choose a size for each piece.</p>}
        <button type="button" className="ks-btn ks-btn--main ks-wide" onClick={addAll} disabled={!buyable.length}>
          <Icon name="bag" size={18} /> Add full look, {rupees(buyable.reduce((n, p) => n + p.product.price, 0))}
        </button>
        {top && <button type="button" className="ks-btn ks-wide" onClick={() => onTry({ product: top, colour: top.colours[0].name })}><Icon name="camera" size={18} /> See the {top.type === 'shirt' ? 'shirt' : 'T-shirt'} on me</button>}
      </div>
    </Panel>
  );
}
