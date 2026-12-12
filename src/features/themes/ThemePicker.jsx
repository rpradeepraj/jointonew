import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../../hooks/useTheme';
import { TEMPLATES } from './templates';

/** Palette button that opens the theme panel. `className` styles the button to suit its header. */
export default function ThemePicker({ className = 'theme-toggle' }) {
  const { theme, template, setMode, setTemplate, isClassic } = useTheme();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const buttonRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const place = () => {
      const r = buttonRef.current.getBoundingClientRect();
      setPos({ top: r.bottom + 10, right: Math.max(12, document.documentElement.clientWidth - r.right) });
    };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (e) => {
      if (!panelRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) setOpen(false);
    };

    place();
    panelRef.current?.querySelector('input:checked')?.focus({ preventScroll: true });
    window.addEventListener('resize', place);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('resize', place);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={className}
        onClick={() => setOpen((v) => !v)}
        aria-label="Choose a theme"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Themes"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4.500 4H15a2 2 0 0 0-1.500 3.300A1.700 1.700 0 0 1 12 22Z" /><circle cx="7.500" cy="11.500" r=".6" fill="currentColor" /><circle cx="12" cy="7.500" r=".6" fill="currentColor" /><circle cx="16.500" cy="11" r=".6" fill="currentColor" /></svg>
      </button>

      {open && createPortal(
        <div ref={panelRef} className="tp-panel" role="dialog" aria-label="Choose a theme" style={{ '--tp-top': `${pos.top}px`, '--tp-right': `${pos.right}px` }}>
          <div className="tp-head">
            <h2 className="tp-title">Themes</h2>
            <button type="button" className="tp-close" onClick={() => { setOpen(false); buttonRef.current?.focus(); }} aria-label="Close themes">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="tp-grid" role="radiogroup" aria-label="Theme">
            {TEMPLATES.map((t) => (
              <label key={t.id} className="tp-card">
                <input type="radio" name="site-template" value={t.id} checked={template === t.id} onChange={() => setTemplate(t.id)} />
                {/* The preview uses the theme's real colours and font, scoped to this box. */}
                <span className="tp-preview tp-scope" data-template={t.id} aria-hidden="true">
                  <span className="tp-sample">Aa</span>
                  <span className="tp-dots"><i /><i /><i /></span>
                  <span className="tp-button" />
                </span>
                <span className="tp-name">{t.name}</span>
                <span className="tp-desc">{t.desc}</span>
              </label>
            ))}
          </div>

          {isClassic && (
            <div className="tp-mode" role="group" aria-label="Classic mode">
              {['light', 'dark'].map((m) => (
                <button key={m} type="button" className={theme === m ? 'active' : ''} aria-pressed={theme === m} onClick={() => setMode(m)}>
                  {m === 'light' ? 'Light' : 'Dark'}
                </button>
              ))}
            </div>
          )}
        </div>,
        document.body
      )}
    </>
  );
}
