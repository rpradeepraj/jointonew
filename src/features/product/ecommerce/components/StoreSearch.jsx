import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import SafeImage, { storeImageFallbacks } from '../../../../components/SafeImage';

const MAX_SUGGESTIONS = 6;

/** Wraps the matching part of `text` in <mark>. */
function Highlight({ text, query }) {
  const q = query.trim();
  if (!q) return text;
  const at = text.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

/**
 * Search box with autocomplete. Typing filters the grid (via onChange) and
 * shows up to 6 matching products; ↑/↓ + Enter or a click picks one.
 */
export default function StoreSearch({ products, value, onChange, onPick, displayName, t }) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const rootRef = useRef(null);
  const listId = useId();

  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];
    const scored = [];
    products.forEach((p) => {
      const name = displayName(p).toLowerCase();
      const english = (p.name || '').toLowerCase();
      let score = -1;
      if (name.startsWith(q) || english.startsWith(q)) score = 0;
      else if (name.includes(q) || english.includes(q)) score = 1;
      else if ((p.ingredients || []).some((i) => i.toLowerCase().includes(q) || t(i).toLowerCase().includes(q))) score = 2;
      else if ((p.category || '').toLowerCase().includes(q)) score = 3;
      if (score >= 0) scored.push({ p, score });
    });
    return scored.sort((a, b) => a.score - b.score).slice(0, MAX_SUGGESTIONS).map((s) => s.p);
  }, [products, value, displayName, t]);

  // Close when clicking outside.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [open]);

  const pick = (product) => {
    onPick(product);
    setOpen(false);
    setActiveIdx(-1);
  };

  const onKeyDown = (e) => {
    if (!open || suggestions.length === 0) {
      if (e.key === 'ArrowDown' && suggestions.length) setOpen(true);
      if (e.key === 'Escape') onChange('');
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Enter') {
      if (activeIdx >= 0) {
        e.preventDefault();
        pick(suggestions[activeIdx]);
      } else {
        setOpen(false);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showList = open && value.trim() !== '';
  const fromPrice = (p) => Math.min(...(p.prices?.length ? p.prices : [p.price || 0]));

  return (
    <div className="store-search" ref={rootRef}>
      <div className="store-search-box">
        <svg className="store-search-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input
          type="search"
          className="store-search-input"
          placeholder={t('Search farm fresh cut vegetables...')}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActiveIdx(-1);
          }}
          onFocus={() => value && setOpen(true)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={activeIdx >= 0 ? `${listId}-${activeIdx}` : undefined}
          aria-label={t('Search farm fresh cut vegetables...')}
          autoComplete="off"
        />
        {value && (
          <button type="button" className="store-search-clear" onClick={() => { onChange(''); setOpen(false); }} aria-label="Clear search">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        )}
      </div>

      {showList && (
        <div className="store-suggest">
          {suggestions.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Suggestions">
              {suggestions.map((p, i) => (
                <li
                  key={p.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === activeIdx}
                  className={`store-suggest-item ${i === activeIdx ? 'active' : ''}`}
                  onMouseEnter={() => setActiveIdx(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(p)}
                >
                  <SafeImage src={p.image} fallbacks={storeImageFallbacks(p.id)} alt="" className="store-suggest-img" />
                  <span className="store-suggest-text">
                    <span className="store-suggest-name"><Highlight text={displayName(p)} query={value} /></span>
                    <span className="store-suggest-meta">{t(p.category || '')}</span>
                  </span>
                  <span className="store-suggest-price">₹{fromPrice(p)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="store-suggest-empty">{t('No products matched your search. Try resetting your filters.')}</p>
          )}
        </div>
      )}
    </div>
  );
}
