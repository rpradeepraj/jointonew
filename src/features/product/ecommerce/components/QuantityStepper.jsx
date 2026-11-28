import React, { useEffect, useRef } from 'react';

const BagIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
);

const MinusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>
);

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
);

/**
 * Reusable quantity control.
 *
 * - quantity === 0 and `onAdd` given → shows an "Add" button.
 * - quantity > 0 → shows − [qty] +. Decrementing to 0 brings "Add" back
 *   (the parent decides what 0 means, e.g. removing the cart line).
 *
 * Props:
 *   quantity     current count (number)
 *   onAdd        called when "Add" is pressed (optional; without it the stepper is always shown)
 *   onChange     called with the new quantity on − / +
 *   max          upper limit (default 99)
 *   addLabel     text for the Add button (translate before passing)
 *   itemLabel    item name for screen-reader labels
 *   variant      'solid' (filled green, for product cards) | 'outline' (compact, for lists)
 */
export default function QuantityStepper({
  quantity,
  onAdd,
  onChange,
  max = 99,
  addLabel = 'Add',
  itemLabel = 'item',
  variant = 'solid'
}) {
  const showAdd = quantity <= 0 && typeof onAdd === 'function';

  // Keep keyboard focus on the control when it swaps between Add and the stepper.
  const plusRef = useRef(null);
  const addRef = useRef(null);
  const wasShowingAdd = useRef(showAdd);
  useEffect(() => {
    if (wasShowingAdd.current !== showAdd) {
      const target = showAdd ? addRef.current : plusRef.current;
      if (document.activeElement === document.body || document.activeElement === null) {
        target?.focus();
      }
      wasShowingAdd.current = showAdd;
    }
  }, [showAdd]);

  const stop = (handler) => (e) => {
    e.stopPropagation();
    handler();
  };

  if (showAdd) {
    return (
      <button
        ref={addRef}
        type="button"
        className={`qty-stepper-add qty-stepper--${variant}`}
        onClick={stop(onAdd)}
        aria-label={`${addLabel} ${itemLabel}`}
      >
        <BagIcon />
        {addLabel}
      </button>
    );
  }

  return (
    <div className={`qty-stepper qty-stepper--${variant}`} role="group" aria-label={`${itemLabel} quantity`}>
      <button
        type="button"
        className="qty-stepper-btn"
        onClick={stop(() => onChange(quantity - 1))}
        aria-label={`Decrease ${itemLabel}`}
      >
        <MinusIcon />
      </button>
      <span className="qty-stepper-val" aria-live="polite">{quantity}</span>
      <button
        ref={plusRef}
        type="button"
        className="qty-stepper-btn"
        onClick={stop(() => onChange(quantity + 1))}
        disabled={quantity >= max}
        aria-label={`Increase ${itemLabel}`}
      >
        <PlusIcon />
      </button>
    </div>
  );
}
