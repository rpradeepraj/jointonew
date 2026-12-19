import React, { useEffect, useRef, useState } from 'react';
import SafeImage from '../../../components/SafeImage';
import { SHOP } from '../config';
import { searchProducts } from '../utils/catalog';
import { rupees } from '../utils/pricing';
import Icon from './Icon';

function Search({ products, term, onTerm, onPick, live }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const box = useRef(null);
  const hits = term.trim() ? searchProducts(products, term).slice(0, 6) : [];
  useEffect(() => {
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, []);
  const choose = (p) => { setOpen(false); setAt(-1); if (!live) onTerm(''); onPick(p); };
  const keys = (e) => {
    if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); setAt((at + 1) % hits.length); }
    else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); setAt((at - 1 + hits.length) % hits.length); }
    else if (e.key === 'Enter') { if (hits[at]) choose(hits[at]); else if (!live && hits[0]) choose(hits[0]); else setOpen(false); }
    else if (e.key === 'Escape') { e.stopPropagation(); if (open && term) setOpen(false); else onTerm(''); }
  };
  const show = open && term.trim();
  return (
    <div className="ks-search" ref={box} role="search">
      <Icon name="search" size={18} />
      <input
        type="text" value={term} placeholder="Find a shirt, tee or shoes" aria-label="Search the shop"
        role="combobox" aria-expanded={!!show} aria-controls="ks-hits" aria-activedescendant={at >= 0 ? `ks-hit-${at}` : undefined} autoComplete="off"
        onChange={(e) => { onTerm(e.target.value); setOpen(true); setAt(-1); }} onFocus={() => setOpen(true)} onKeyDown={keys}
      />
      {term && <button type="button" onClick={() => onTerm('')} aria-label="Clear search"><Icon name="x" size={16} /></button>}
      {show && (
        <ul id="ks-hits" role="listbox">
          {hits.map((p, i) => (
            <li key={p.id} id={`ks-hit-${i}`} role="option" aria-selected={i === at} onClick={() => choose(p)}>
              <SafeImage src={p.images[0]} alt="" /><span>{p.name}</span><b>{rupees(p.price)}</b>
            </li>
          ))}
          {!hits.length && <li className="none">Nothing found for “{term}”</li>}
        </ul>
      )}
    </div>
  );
}

export default function ShopHeader({ products, term, onTerm, onPick, view, onView, can3D, sound, onSound, wishCount, onWish, count, onBag, onBack }) {
  return (
    <div className="ks-head">
      <button type="button" className="ks-icon" onClick={onBack} aria-label="Leave the shop"><Icon name="back" /></button>
      <h1>{SHOP.name}</h1>
      <Search products={products} term={term} onTerm={onTerm} onPick={onPick} live={view === 'list'} />
      <div className="ks-head-acts">
        {can3D && (
          <button type="button" className="ks-icon ks-view" onClick={() => onView(view === '3d' ? 'list' : '3d')}>
            <Icon name={view === '3d' ? 'grid' : 'store'} /><span>{view === '3d' ? 'List view' : 'Walk-in view'}</span>
          </button>
        )}
        <button type="button" className="ks-icon ks-sound" onClick={onSound} aria-pressed={sound} aria-label="Shop sounds"><Icon name={sound ? 'sound' : 'mute'} /></button>
        <button type="button" className="ks-icon" onClick={onWish} aria-label={`Wishlist, ${wishCount} saved`}><Icon name="heart" />{wishCount > 0 && <i>{wishCount}</i>}</button>
        <button type="button" className="ks-icon ks-bag" onClick={onBag} aria-label={`Bag, ${count} items`}><Icon name="bag" />{count > 0 && <i key={count}>{count}</i>}</button>
      </div>
    </div>
  );
}
