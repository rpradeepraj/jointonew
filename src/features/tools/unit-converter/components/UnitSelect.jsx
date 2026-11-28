import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

/**
 * Custom unit picker: a button that opens a searchable list of units, grouped by
 * system, with radio-style options. Keyboard: ↑/↓ move, Enter selects, Esc closes.
 */
export default function UnitSelect({ id, units, value, onChange, label }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  const selected = units.find((u) => u.id === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return units;
    return units.filter((u) =>
      [u.name, u.short, u.group, u.note || ''].some((t) => t.toLowerCase().includes(q))
    );
  }, [units, query]);

  const groups = [...new Set(filtered.map((u) => u.group))];

  const openList = () => {
    setQuery('');
    setActiveIdx(Math.max(0, units.findIndex((u) => u.id === value)));
    setOpen(true);
  };

  const close = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  const choose = (unitId) => {
    onChange(unitId);
    close();
  };

  // Focus the search box when opening.
  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  // Close when clicking outside.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) close(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [open]);

  // Keep the highlighted option in view.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector(`[data-idx="${activeIdx}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, open]);

  const onSearchKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[activeIdx]) choose(filtered[activeIdx].id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      close(false);
    }
  };

  const activeOptionId = filtered[activeIdx] ? `${listId}-${filtered[activeIdx].id}` : undefined;

  return (
    <div className={`uc-select ${open ? 'open' : ''}`} ref={rootRef}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        className="uc-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${selected?.name ?? ''}`}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            openList();
          }
        }}
      >
        <span className="uc-select-value">
          <span className="uc-select-name">{selected?.name}</span>
          <span className="uc-select-short">{selected?.short}</span>
        </span>
        <svg className="uc-select-chevron" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>

      {selected?.note && <span className="uc-select-note">{selected.note}</span>}

      {open && (
        <div className="uc-select-pop">
          <div className="uc-select-search">
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input
              ref={searchRef}
              type="text"
              placeholder="Search units…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIdx(0);
              }}
              onKeyDown={onSearchKey}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={activeOptionId}
              aria-label={`Search ${label.toLowerCase()}`}
            />
          </div>

          <ul className="uc-select-list" id={listId} role="listbox" aria-label={label} ref={listRef}>
            {filtered.length === 0 && <li className="uc-select-empty">No units match “{query}”</li>}
            {groups.map((group) => (
              <li key={group} role="presentation">
                <span className="uc-select-group">{group}</span>
                <ul role="group" aria-label={group}>
                  {filtered
                    .filter((u) => u.group === group)
                    .map((u) => {
                      const idx = filtered.indexOf(u);
                      const isSelected = u.id === value;
                      return (
                        <li
                          key={u.id}
                          id={`${listId}-${u.id}`}
                          data-idx={idx}
                          role="option"
                          aria-selected={isSelected}
                          className={`uc-option ${isSelected ? 'selected' : ''} ${idx === activeIdx ? 'active' : ''}`}
                          onMouseEnter={() => setActiveIdx(idx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => choose(u.id)}
                        >
                          <span className="uc-radio" aria-hidden="true" />
                          <span className="uc-option-text">
                            <span className="uc-option-name">{u.name}</span>
                            {u.note && <span className="uc-option-note">{u.note}</span>}
                          </span>
                          <span className="uc-option-short">{u.short}</span>
                        </li>
                      );
                    })}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
