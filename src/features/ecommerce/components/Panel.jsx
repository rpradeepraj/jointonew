import React, { useEffect, useRef } from 'react';
import Icon from './Icon';

/** Side panel on wide screens, bottom sheet on phones. Handles focus and Esc. */
export default function Panel({ title, onClose, children, footer, className = '', see = false, onBack }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll('a[href],button:not(:disabled),input,select,textarea,[tabindex="0"]')].filter((n) => n.offsetParent);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, []);

  return (
    <>
      {!see && <div className="ks-veil" onClick={onClose} aria-hidden="true" />}
      <div className={`ks-panel ${see ? 'ks-panel--see' : ''} ${className}`} role="dialog" aria-modal={!see} aria-label={title} tabIndex={-1} ref={ref}>
        <div className="ks-panel-head">
          {onBack && <button type="button" className="ks-icon" onClick={onBack} aria-label="Back to bag"><Icon name="back" /></button>}
          <h2>{title}</h2>
          <button type="button" className="ks-icon" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="ks-panel-body">{children}</div>
        {footer && <div className="ks-panel-foot">{footer}</div>}
      </div>
    </>
  );
}
