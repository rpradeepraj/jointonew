import React, { useEffect, useRef, useState } from 'react';
import SafeImage from '../../../components/SafeImage';
import { related } from '../utils/catalog';
import { typeLabel } from '../config';
import Icon from './Icon';
import Panel from './Panel';
import { MiniRow, Price } from './Bits';

const WHO = { men: 'Men', women: 'Women', unisex: 'Unisex' };

/** `colour` is owned by the shop so the 3D item can match it. */
export default function ProductPanel({ product, products, recent, colour, onColour, inBag, wished, onWish, onAdd, onTry, onPick, onClose, onBeside, position, see }) {
  const [size, setSize] = useState(product.sizes.length === 1 ? product.sizes[0] : '');
  const [photo, setPhoto] = useState(0);
  const [ask, setAsk] = useState(false);
  const [note, setNote] = useState('');
  const left = product.stock - inBag;
  const top = useRef(null);

  // The panel stays open while you move between products, so start fresh for each one.
  useEffect(() => {
    setSize(product.sizes.length === 1 ? product.sizes[0] : '');
    setPhoto(0); setAsk(false); setNote('');
    top.current?.parentElement.scrollTo(0, 0);
  }, [product]);

  const add = () => {
    if (!size) { setAsk(true); return; }
    onAdd(product, size, colour);
  };
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}?tab=product&view=smartshop&item=${product.id}`;
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else { await navigator.clipboard.writeText(url); setNote('Link copied'); }
    } catch { /* closed the share sheet */ }
  };

  return (
    <Panel
      title={product.name}
      onClose={onClose}
      see={see}
      className="ks-product"
      footer={(
        <div className="ks-buy">
          <button type="button" className={`ks-icon ks-wish ${wished ? 'on' : ''}`} onClick={onWish} aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}>
            <Icon name="heart" fill={wished ? 'currentColor' : 'none'} />
          </button>
          <button type="button" className="ks-btn ks-btn--main" onClick={add} disabled={left <= 0}>
            <Icon name="bag" size={18} />
            {product.stock <= 0 ? 'Sold out' : left <= 0 ? 'All of them are in your bag' : 'Add to bag'}
          </button>
        </div>
      )}
    >
      <div className="ks-beside" ref={top}>
        <button type="button" className="ks-btn" onClick={() => onBeside(-1)}><Icon name="back" size={18} /> Previous</button>
        <span>{position[0]} of {position[1]}</span>
        <button type="button" className="ks-btn" onClick={() => onBeside(1)}>Next <Icon name="next" size={18} /></button>
      </div>
      <div className="ks-product-top">
        <div className="ks-photo">
          <SafeImage src={product.images[photo]} alt={`${product.name} in ${product.colours[0].name}`} />
          {product.images.length > 1 && (
            <div className="ks-thumbs">
              {product.images.map((src, i) => (
                <button key={src} type="button" onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === photo}><SafeImage src={src} alt="" /></button>
              ))}
            </div>
          )}
        </div>
        <div className="ks-product-facts">
          <p className="ks-meta">{WHO[product.gender]}, {typeLabel(product.type)}</p>
          <Price product={product} />
          {product.stock > 0 && product.stock <= 5 && <p className="ks-low">Only {product.stock} left</p>}
          <p className="ks-desc">{product.description}</p>
        </div>
      </div>

      <fieldset className="ks-pick">
        <legend>Colour <span>{colour}</span></legend>
        <div className="ks-swatches">
          {product.colours.map((c) => (
            <label key={c.name} title={c.name}>
              <input type="radio" name="ks-colour" checked={c.name === colour} onChange={() => onColour(c.name)} />
              <span style={{ background: c.hex }}><span className="ks-sr">{c.name}</span></span>
            </label>
          ))}
        </div>
        {colour !== product.colours[0].name && <p className="ks-hint">The photo shows {product.colours[0].name}.</p>}
      </fieldset>

      <fieldset className={`ks-pick ${ask && !size ? 'ks-ask' : ''}`}>
        <legend>Size <span>{size}</span></legend>
        <div className="ks-sizes">
          {product.sizes.map((s) => (
            <label key={s}>
              <input type="radio" name="ks-size" checked={s === size} onChange={() => { setSize(s); setAsk(false); }} />
              <span>{s}</span>
            </label>
          ))}
        </div>
        {ask && !size && <p className="ks-error" role="alert">Choose a size first.</p>}
      </fieldset>

      {product.type !== 'shoes' && <button type="button" className="ks-btn ks-wide" onClick={() => onTry({ product, colour })}><Icon name="camera" size={18} /> See it on me</button>}

      <button type="button" className="ks-link" onClick={share}><Icon name="share" size={16} /> {note || 'Share this item'}</button>

      <MiniRow title="Goes well with" products={related(product, products)} onPick={onPick} />
      <MiniRow title="You looked at" products={recent} onPick={onPick} />
    </Panel>
  );
}
