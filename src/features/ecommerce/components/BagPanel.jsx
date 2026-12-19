import React, { useRef, useState } from 'react';
import SafeImage from '../../../components/SafeImage';
import LocationPicker from '../../product/ecommerce/components/LocationPicker';
import { FIELD_ORDER, LIMITS, normalizePhone, validateAll, validateField } from '../../product/ecommerce/utils/checkoutValidation';
import { readStored, writeStored } from '../../../utils/storage';
import { findCoupon, rupees } from '../utils/pricing';
import Icon from './Icon';
import Panel from './Panel';
import { Stepper } from './Bits';

const EMPTY = { name: '', phone: '', address: '', area: '', pincode: '', notes: '', location: null };
const same = (s) => s;

function Totals({ sum }) {
  return (
    <dl className="ks-totals">
      <div><dt>Subtotal</dt><dd>{rupees(sum.subtotal)}</dd></div>
      {sum.coupon && <div className="ks-good"><dt>Coupon {sum.coupon.code}</dt><dd>−{rupees(sum.discount)}</dd></div>}
      <div className="ks-total"><dt>Total</dt><dd>{rupees(sum.total)}</dd></div>
    </dl>
  );
}

function Coupon({ bag, coupons }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const { sum, code, setCode } = bag;
  if (code) {
    return (
      <div className={`ks-coupon-on ${sum.coupon ? '' : 'off'}`}>
        <Icon name="tag" size={16} />
        <span>{sum.coupon ? `${code} applied. You save ${rupees(sum.discount)}.` : sum.couponError}</span>
        <button type="button" className="ks-link" onClick={() => setCode('')}>Remove</button>
      </div>
    );
  }
  const apply = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const r = findCoupon(text, coupons, sum.subtotal);
    if (r.error) setError(r.error);
    else { setCode(r.coupon.code); setText(''); setError(''); }
  };
  return (
    <form className="ks-coupon" onSubmit={apply}>
      <label htmlFor="ks-code">Coupon code</label>
      <div>
        <input id="ks-code" value={text} onChange={(e) => { setText(e.target.value); setError(''); }} autoCapitalize="characters" autoComplete="off" aria-invalid={!!error} aria-describedby="ks-code-error" />
        <button type="submit" className="ks-btn">Apply</button>
      </div>
      <p id="ks-code-error" className="ks-error" role="alert">{error}</p>
    </form>
  );
}

const FIELDS = [
  { id: 'name', label: 'Full name', auto: 'name', max: LIMITS.name },
  { id: 'phone', label: 'Mobile number', auto: 'tel-national', mode: 'numeric', max: 14 },
  { id: 'address', label: 'Address', auto: 'street-address', area: true, max: LIMITS.address, hint: 'House or flat number, street, landmark' },
  { id: 'pincode', label: 'Pincode', auto: 'postal-code', mode: 'numeric', max: 6, half: true },
  { id: 'area', label: 'Area (optional)', auto: 'address-level2', max: LIMITS.area, half: true },
  { id: 'notes', label: 'Note for the shop (optional)', area: true, max: LIMITS.notes }
];

export default function BagPanel({ bag, coupons, onClose, onBrowse, onPay }) {
  const { lines, sum, setQty } = bag;
  const [step, setStep] = useState('bag');
  const [customer, setCustomer] = useState(() => ({ ...EMPTY, ...readStored('kvp_shop_customer', {}) }));
  const [errors, setErrors] = useState({});
  const form = useRef(null);

  const change = (id, value) => {
    const next = { ...customer, [id]: id === 'pincode' ? value.replace(/\D/g, '') : value };
    setCustomer(next);
    if (errors[id]) setErrors({ ...errors, [id]: validateField(id, next, 'delivery') });
  };
  const submit = (e) => {
    e.preventDefault();
    const found = validateAll(customer, 'delivery');
    setErrors(found);
    const first = FIELD_ORDER.find((f) => found[f]);
    if (first) { form.current.querySelector(`#ks-${first}`)?.focus(); return; }
    const clean = { ...customer, name: customer.name.trim(), phone: normalizePhone(customer.phone), address: customer.address.trim() };
    writeStored('kvp_shop_customer', clean);
    onPay(clean);
  };

  if (!lines.length) {
    return (
      <Panel title="Your bag" onClose={onClose}>
        <div className="ks-empty">
          <span className="ks-empty-bag"><Icon name="bag" size={44} /></span>
          <p>Your bag is empty.</p>
          <button type="button" className="ks-btn ks-btn--main" onClick={onBrowse}>Look around the shop</button>
        </div>
      </Panel>
    );
  }

  if (step === 'details') {
    return (
      <Panel
        title="Delivery details" onClose={onClose} onBack={() => setStep('bag')}
        footer={<><Totals sum={sum} /><button type="submit" form="ks-details" className="ks-btn ks-btn--main ks-wide">Go to the billing counter <Icon name="next" size={18} /></button></>}
      >
        <form id="ks-details" className="ks-form" onSubmit={submit} noValidate ref={form}>
          <div className="ks-locate">
            <LocationPicker
              value={customer.location} lang="EN" t={same}
              onChange={(location) => setCustomer((c) => ({ ...c, location }))}
              onPlace={({ area, postcode }) => setCustomer((c) => ({ ...c, area: c.area || area || '', pincode: c.pincode || String(postcode || '').replace(/\D/g, '').slice(0, 6) }))}
            />
          </div>
          {FIELDS.map((f) => {
            const props = {
              id: `ks-${f.id}`, value: customer[f.id], maxLength: f.max, autoComplete: f.auto, inputMode: f.mode,
              onChange: (e) => change(f.id, e.target.value),
              onBlur: () => customer[f.id] && setErrors((p) => ({ ...p, [f.id]: validateField(f.id, customer, 'delivery') })),
              'aria-invalid': !!errors[f.id], 'aria-describedby': `ks-${f.id}-help`
            };
            return (
              <div key={f.id} className={`ks-field ${f.half ? 'half' : ''}`}>
                <label htmlFor={props.id}>{f.label}</label>
                {f.area ? <textarea rows={2} {...props} /> : <input type={f.id === 'phone' ? 'tel' : 'text'} {...props} />}
                <p id={`ks-${f.id}-help`} className={errors[f.id] ? 'ks-error' : 'ks-hint'}>{errors[f.id] || f.hint || ''}</p>
              </div>
            );
          })}
        </form>
      </Panel>
    );
  }

  return (
    <Panel
      title={`Your bag (${sum.count})`} onClose={onClose}
      footer={(
        <>
          <Totals sum={sum} />
          <p className="ks-hint">The shop confirms the delivery charge on WhatsApp.</p>
          <button type="button" className="ks-btn ks-btn--main ks-wide" onClick={() => setStep('details')}>Continue <Icon name="next" size={18} /></button>
        </>
      )}
    >
      <ul className="ks-lines">
        {lines.map((l) => (
          <li key={l.key}>
            <SafeImage src={l.product.images[0]} alt="" />
            <div>
              <strong>{l.product.name}</strong>
              <span className="ks-hint">Size {l.size}, {l.colour}</span>
              <div>
                <Stepper qty={l.qty} max={l.qty + l.product.stock - bag.inBag(l.id)} onChange={(q) => setQty(l.key, q)} label={l.product.name} />
                <b>{rupees(l.product.price * l.qty)}</b>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Coupon bag={bag} coupons={coupons} />
    </Panel>
  );
}
