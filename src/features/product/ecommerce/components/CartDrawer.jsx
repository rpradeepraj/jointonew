import React, { useEffect, useRef, useState } from 'react';
import { readStored, writeStored } from '../../../../utils/storage';
import QuantityStepper from './QuantityStepper';
import LocationPicker from './LocationPicker';
import SafeImage, { storeImageFallbacks } from '../../../../components/SafeImage';
import { productImage } from '../utils/productImages';
import {
  MIN_DELIVERY_ORDER,
  DELIVERY_SLOTS,
  cartSubtotal,
  buildOrderMessage,
  whatsappOrderUrl
} from '../utils/orderMessage';
import {
  LIMITS,
  FIELD_ORDER,
  normalizePhone,
  validateField,
  validateAll,
  pincodeWarning
} from '../utils/checkoutValidation';

const CUSTOMER_KEY = 'j2n_store_customer';
const EMPTY_CUSTOMER = { name: '', phone: '', address: '', area: '', pincode: '', location: null, slot: 'morning', notes: '' };

const Icon = ({ d, size = 18, ...rest }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
    {d.map((p) => <path key={p} d={p} />)}
  </svg>
);

const ICONS = {
  bag: ['M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z', 'M3 6h18', 'M16 10a4 4 0 0 1-8 0'],
  truck: ['M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2', 'M15 18H9', 'M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14', 'M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0', 'M15 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0'],
  store: ['m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7', 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8', 'M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4', 'M2 7h20', 'M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7'],
  user: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8'],
  pin: ['M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0', 'M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6'],
  clock: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20', 'M12 6v6l4 2'],
  sun: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8', 'M12 2v2', 'M12 20v2', 'm4.93 4.93 1.41 1.41', 'm17.66 17.66 1.41 1.41', 'M2 12h2', 'M20 12h2', 'm6.34 17.66-1.41 1.41', 'm19.07 4.93-1.41 1.41'],
  sunset: ['M12 10V2', 'm4.93 10.93 1.41 1.41', 'M2 18h2', 'M20 18h2', 'm19.07 10.93-1.41 1.41', 'M22 22H2', 'm16 6-4 4-4-4', 'M16 18a4 4 0 0 0-8 0'],
  note: ['M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z', 'M14 2v4a2 2 0 0 0 2 2h4', 'M10 9H8', 'M16 13H8', 'M16 17H8'],
  alert: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20', 'M12 8v4', 'M12 16h.01'],
  check: ['M20 6 9 17l-5-5'],
  send: ['M22 2 11 13', 'm22 2-7 20-4-9-9-4Z'],
  back: ['m15 18-6-6 6-6'],
  x: ['M18 6 6 18', 'm6 6 12 12'],
  trash: ['M3 6h18', 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6', 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2', 'M10 11v6', 'M14 11v6'],
  arrow: ['M5 12h14', 'm12 5 7 7-7 7']
};

const SLOT_ICONS = { morning: ICONS.sun, evening: ICONS.sunset };

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  lang,
  t,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart
}) {
  const [step, setStep] = useState('cart');
  const [confirmClear, setConfirmClear] = useState(false);
  const [customer, setCustomer] = useState(() => ({ ...EMPTY_CUSTOMER, ...readStored(CUSTOMER_KEY, {}) }));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitTried, setSubmitTried] = useState(false);
  const [orderType, setOrderType] = useState('delivery');
  const closeBtnRef = useRef(null);
  const formRef = useRef(null);

  const subtotal = cartSubtotal(cartItems);
  const itemCount = cartItems.reduce((n, i) => n + i.quantity, 0);
  const deliveryAllowed = subtotal >= MIN_DELIVERY_ORDER;
  const effectiveOrderType = deliveryAllowed ? orderType : 'pickup';
  const pinWarn = pincodeWarning(customer, effectiveOrderType);

  // Reset transient state whenever the drawer opens; move focus inside it.
  useEffect(() => {
    if (isOpen) {
      setStep('cart');
      setConfirmClear(false);
      setErrors({});
      setTouched({});
      setSubmitTried(false);
      closeBtnRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Leave the details step if the cart empties.
  useEffect(() => {
    if (cartItems.length === 0) setStep('cart');
  }, [cartItems.length]);

  // Re-check visible errors when the order type changes (address rules differ).
  useEffect(() => {
    setErrors((prev) => {
      const next = { ...prev };
      ['address', 'pincode'].forEach((f) => {
        if (touched[f] || submitTried) next[f] = validateField(f, customer, effectiveOrderType) || undefined;
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveOrderType]);

  const displayName = (item) => (lang === 'TA' ? item.nameTa || t(item.name) : item.name);

  const setField = (field, value) => {
    const next = { ...customer, [field]: value };
    setCustomer(next);
    // Live re-validation only after the field was visited (or a submit was tried).
    if (touched[field] || submitTried) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, next, effectiveOrderType) || undefined }));
    }
  };

  const onBlurField = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, customer, effectiveOrderType) || undefined }));
  };

  const setLocation = (location) => setCustomer((prev) => ({ ...prev, location }));

  // Fill area / pincode from the map pin, but never overwrite what the customer typed.
  const handlePlace = ({ area, postcode }) => {
    setCustomer((prev) => ({
      ...prev,
      area: prev.area.trim() ? prev.area : (area || ''),
      pincode: prev.pincode.trim() ? prev.pincode : (postcode || '').replace(/\D/g, '').slice(0, 6)
    }));
  };

  const handleClear = () => {
    if (confirmClear) {
      onClearCart();
      setConfirmClear(false);
    } else {
      setConfirmClear(true);
    }
  };

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    setSubmitTried(true);
    const nextErrors = validateAll(customer, effectiveOrderType);
    setErrors(nextErrors);
    const firstBad = FIELD_ORDER.find((f) => nextErrors[f]);
    if (firstBad) {
      formRef.current?.querySelector(`#co-${firstBad}`)?.focus();
      return;
    }

    const clean = { ...customer, name: customer.name.trim(), phone: normalizePhone(customer.phone) };
    writeStored(CUSTOMER_KEY, clean);
    const message = buildOrderMessage(cartItems, clean, effectiveOrderType);
    window.open(whatsappOrderUrl(message), '_blank', 'noopener,noreferrer');
  };

  const errorCount = Object.values(errors).filter(Boolean).length;
  const fieldProps = (field) => ({
    id: `co-${field}`,
    value: customer[field],
    onChange: (e) => setField(field, e.target.value),
    onBlur: onBlurField(field),
    'aria-invalid': errors[field] ? 'true' : undefined,
    'aria-describedby': errors[field] ? `co-${field}-error` : undefined
  });

  return (
    <>
      <div
        className={`cart-drawer-backdrop ${isOpen ? 'active' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`cart-drawer ${isOpen ? 'active' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={step === 'details' ? t('Delivery Details') : t('Your Cart')}
        inert={!isOpen}
      >
        <div className="cart-header">
          {step === 'details' ? (
            <button type="button" className="cart-back-btn" onClick={() => setStep('cart')}>
              <Icon d={ICONS.back} size={16} strokeWidth="2.5" />
              {t('Back to Cart')}
            </button>
          ) : (
            <h2 className="cart-title">
              <Icon d={ICONS.bag} size={22} className="cart-title-icon" />
              {t('Your Cart')}
              {itemCount > 0 && <span className="cart-title-count">{itemCount}</span>}
            </h2>
          )}
          <button ref={closeBtnRef} type="button" className="cart-close-btn" onClick={onClose} aria-label="Close cart">
            <Icon d={ICONS.x} size={22} />
          </button>
        </div>

        {/* Step indicator */}
        {cartItems.length > 0 && (
          <ol className="co-steps" aria-label="Checkout steps">
            <li className={step === 'cart' ? 'current' : 'done'}>
              <span className="co-step-num">{step === 'cart' ? '1' : <Icon d={ICONS.check} size={13} strokeWidth="3" />}</span>
              {t('Cart')}
            </li>
            <li className="co-step-line" aria-hidden="true" />
            <li className={step === 'details' ? 'current' : ''}>
              <span className="co-step-num">2</span>
              {t('Details')}
            </li>
          </ol>
        )}

        {step === 'cart' ? (
          <>
            <div className="cart-body">
              {cartItems.length === 0 ? (
                <div className="cart-empty-state">
                  <Icon d={ICONS.bag} size={60} strokeWidth="1" className="cart-empty-icon" />
                  <p className="empty-text-title">{t('Your cart is empty')}</p>
                  <p className="empty-text-desc">{t('Choose from our farm-fresh cut vegetables to start cooking.')}</p>
                  <button type="button" className="btn btn-green btn-small" onClick={onClose} style={{ marginTop: '1.25rem' }}>
                    {t('Browse Products')}
                  </button>
                </div>
              ) : (
                <ul className="cart-items-list">
                  {cartItems.map((item) => (
                    <li key={`${item.id}-${item.size}`} className="cart-item">
                      <SafeImage src={productImage(item.id, item.image)} fallbacks={storeImageFallbacks(item.id)} alt="" className="cart-item-img" />
                      <div className="cart-item-details">
                        <div className="cart-item-top">
                          <h4 className="cart-item-name">{displayName(item)}</h4>
                          <button
                            type="button"
                            className="item-remove-btn"
                            onClick={() => onRemoveItem(item.id, item.size)}
                            aria-label={`${t('Remove item')}: ${item.name}`}
                            title={t('Remove item')}
                          >
                            <Icon d={ICONS.trash} size={15} />
                          </button>
                        </div>
                        <div className="cart-item-meta">
                          <span className="cart-item-size">{item.size}</span>
                          <span className="cart-item-price">₹{item.price} {t('each')}</span>
                        </div>
                        <div className="cart-item-controls">
                          <QuantityStepper
                            variant="outline"
                            quantity={item.quantity}
                            onChange={(qty) => onUpdateQuantity(item.id, item.size, qty)}
                            itemLabel={`${item.name} (${item.size})`}
                          />
                          <span className="cart-item-subtotal">₹{item.price * item.quantity}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="cart-footer">
                <dl className="cart-totals">
                  <div><dt>{t('Items')}</dt><dd>{itemCount}</dd></div>
                  <div><dt>{t('Subtotal')}</dt><dd>₹{subtotal}</dd></div>
                  <div>
                    <dt>{t('Delivery')}</dt>
                    <dd className={deliveryAllowed ? 'cart-free' : ''}>{deliveryAllowed ? t('Free') : t('Pick-up only')}</dd>
                  </div>
                  <div className="cart-totals-total"><dt>{t('Total')}</dt><dd>₹{subtotal}</dd></div>
                </dl>

                {deliveryAllowed ? (
                  <div className="cart-alert-box success">
                    <Icon d={ICONS.check} size={15} strokeWidth="3" />
                    <span>{t('Your order qualifies for Home Delivery in Chennai!')}</span>
                  </div>
                ) : (
                  <div className="cart-alert-box warning">
                    <div className="delivery-progress-text">
                      {t('Add more for free home delivery')}: <strong>₹{MIN_DELIVERY_ORDER - subtotal}</strong>
                    </div>
                    <div className="delivery-progress" aria-hidden="true">
                      <span style={{ width: `${Math.min(100, (subtotal / MIN_DELIVERY_ORDER) * 100)}%` }} />
                    </div>
                  </div>
                )}

                <button type="button" className="btn btn-green btn-full checkout-btn" onClick={() => setStep('details')}>
                  {t('Continue to Checkout')}
                  <Icon d={ICONS.arrow} size={16} strokeWidth="2.5" style={{ marginLeft: '6px' }} />
                </button>
                <button
                  type="button"
                  className={`clear-cart-link ${confirmClear ? 'confirming' : ''}`}
                  onClick={handleClear}
                  onBlur={() => setConfirmClear(false)}
                >
                  <Icon d={ICONS.trash} size={14} />
                  {confirmClear ? t('Tap again to clear') : t('Clear Cart')}
                </button>
              </div>
            )}
          </>
        ) : (
          <form className="checkout-form" onSubmit={handlePlaceOrder} noValidate ref={formRef}>
            <div className="cart-body co-body">
              {submitTried && errorCount > 0 && (
                <div className="co-error-summary" role="alert">
                  <Icon d={ICONS.alert} size={18} />
                  {errorCount === 1 ? t('Please fix 1 field below') : `${t('Please fix the fields below')} (${errorCount})`}
                </div>
              )}

              {/* 1. Order type */}
              <Section icon={ICONS.truck} title={t('How would you like to receive it?')}>
                <div className="co-choice-grid" role="radiogroup" aria-label={t('Order Type')}>
                  <Choice
                    name="orderType"
                    value="delivery"
                    checked={effectiveOrderType === 'delivery'}
                    disabled={!deliveryAllowed}
                    onChange={() => setOrderType('delivery')}
                    icon={ICONS.truck}
                    title={t('Home Delivery')}
                    hint={deliveryAllowed ? t('Delivered to your door') : t('Minimum ₹199 for home delivery')}
                  />
                  <Choice
                    name="orderType"
                    value="pickup"
                    checked={effectiveOrderType === 'pickup'}
                    onChange={() => setOrderType('pickup')}
                    icon={ICONS.store}
                    title={t('Self Pick-Up')}
                    hint={t('Collect from our facility')}
                  />
                </div>
              </Section>

              {/* 2. Contact */}
              <Section icon={ICONS.user} title={t('Contact details')}>
                <Field id="co-name" label={t('Full Name')} error={t(errors.name || '')} required>
                  <input type="text" autoComplete="name" placeholder={t('e.g. Priya Raman')} maxLength={LIMITS.name + 10} {...fieldProps('name')} />
                </Field>
                <Field id="co-phone" label={t('Mobile Number')} error={t(errors.phone || '')} required hint={t('We will confirm your order on this WhatsApp number')}>
                  <div className={`co-phone ${errors.phone ? 'invalid' : ''}`}>
                    <span className="co-phone-prefix" aria-hidden="true">+91</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="98765 43210"
                      {...fieldProps('phone')}
                      value={customer.phone}
                      onChange={(e) => setField('phone', normalizePhone(e.target.value))}
                      maxLength={10}
                    />
                  </div>
                </Field>
              </Section>

              {/* 3. Address (delivery only) */}
              {effectiveOrderType === 'delivery' && (
                <Section icon={ICONS.pin} title={t('Delivery address')}>
                  <div className="checkout-field">
                    <span className="checkout-label">{t('Delivery Location')} <span className="co-optional">({t('optional')})</span></span>
                    <LocationPicker value={customer.location} onChange={setLocation} onPlace={handlePlace} lang={lang} t={t} />
                  </div>
                  <Field id="co-address" label={t('Delivery Address')} error={t(errors.address || '')} required count={[customer.address.length, LIMITS.address]}>
                    <textarea rows="2" autoComplete="street-address" placeholder={t('House / flat no., street, landmark')} maxLength={LIMITS.address} {...fieldProps('address')} />
                  </Field>
                  <div className="co-row">
                    <Field id="co-area" label={t('Area / Locality')} error={t(errors.area || '')}>
                      <input type="text" placeholder={t('e.g. Adyar')} maxLength={LIMITS.area} {...fieldProps('area')} />
                    </Field>
                    <Field id="co-pincode" label={t('Pincode')} error={t(errors.pincode || '')} warning={!errors.pincode && pinWarn ? t(pinWarn) : ''} required>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        placeholder="600020"
                        maxLength={6}
                        {...fieldProps('pincode')}
                        onChange={(e) => setField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                      />
                    </Field>
                  </div>
                </Section>
              )}

              {/* 4. Slot */}
              <Section icon={ICONS.clock} title={effectiveOrderType === 'delivery' ? t('Delivery slot') : t('Pick-up slot')}>
                <div className="co-choice-grid" role="radiogroup" aria-label={t('Preferred Slot')}>
                  {DELIVERY_SLOTS.map((slot) => {
                    const [label, time] = slot.label.split(' (');
                    return (
                      <Choice
                        key={slot.id}
                        name="slot"
                        value={slot.id}
                        checked={customer.slot === slot.id}
                        onChange={() => setField('slot', slot.id)}
                        icon={SLOT_ICONS[slot.id] || ICONS.clock}
                        title={t(label)}
                        hint={time ? time.replace(')', '') : ''}
                      />
                    );
                  })}
                </div>
              </Section>

              {/* 5. Notes */}
              <Section icon={ICONS.note} title={t('Notes for us')} optional={t('optional')}>
                <Field id="co-notes" label={t('Notes (optional)')} srOnlyLabel error={t(errors.notes || '')} count={[customer.notes.length, LIMITS.notes]}>
                  <textarea rows="2" placeholder={t('e.g. Less spicy cut, call before delivery')} maxLength={LIMITS.notes} {...fieldProps('notes')} />
                </Field>
              </Section>

              <p className="checkout-privacy">{t('Your details are saved on this device for next time.')}</p>
            </div>

            <div className="cart-footer co-footer">
              <div className="co-summary">
                <span>
                  {itemCount} {t('items')} · {effectiveOrderType === 'delivery' ? t('Home Delivery') : t('Self Pick-Up')}
                </span>
                <strong>₹{subtotal}</strong>
              </div>
              <button type="submit" className="btn btn-green btn-full checkout-btn">
                <Icon d={ICONS.send} size={16} style={{ marginRight: '6px' }} />
                {t('Order via WhatsApp')}
              </button>
              <p className="co-footnote">{t('Opens WhatsApp with your order ready to send.')}</p>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

function Section({ icon, title, optional, children }) {
  return (
    <section className="co-section">
      <h3 className="co-section-title">
        <span className="co-section-icon"><Icon d={icon} size={16} /></span>
        {title}
        {optional && <span className="co-optional">({optional})</span>}
      </h3>
      {children}
    </section>
  );
}

function Choice({ name, value, checked, disabled, onChange, icon, title, hint }) {
  return (
    <label className={`co-choice ${checked ? 'active' : ''} ${disabled ? 'disabled' : ''}`}>
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={onChange} />
      <span className="co-choice-icon"><Icon d={icon} size={18} /></span>
      <span className="co-choice-text">
        <strong>{title}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <span className="co-choice-check" aria-hidden="true"><Icon d={ICONS.check} size={12} strokeWidth="3.5" /></span>
    </label>
  );
}

function Field({ id, label, error, warning, hint, required, count, srOnlyLabel, children }) {
  const describedBy = [error && `${id}-error`, !error && warning && `${id}-warn`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  // Inputs inside (e.g. the +91 wrapper) get the shared class + described-by.
  const decorate = (el) => {
    if (!React.isValidElement(el)) return el;
    if (el.type === 'input' || el.type === 'textarea') {
      return React.cloneElement(el, { className: 'checkout-input', 'aria-describedby': describedBy, 'aria-required': required || undefined });
    }
    return React.cloneElement(el, {}, React.Children.map(el.props.children, decorate));
  };
  return (
    <div className={`checkout-field ${error ? 'has-error' : ''} ${!error && warning ? 'has-warning' : ''}`}>
      <div className="co-label-row">
        <label className={`checkout-label ${srOnlyLabel ? 'sr-only' : ''}`} htmlFor={id}>
          {label}{required && <span className="co-required" aria-hidden="true"> *</span>}
        </label>
        {count && <span className={`co-count ${count[0] > count[1] * 0.9 ? 'near' : ''}`}>{count[0]}/{count[1]}</span>}
      </div>
      {decorate(children)}
      {error ? (
        <p id={`${id}-error`} className="checkout-error">
          <Icon d={ICONS.alert} size={13} /> {error}
        </p>
      ) : warning ? (
        <p id={`${id}-warn`} className="co-warning">{warning}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="co-hint">{hint}</p>
      ) : null}
    </div>
  );
}
