import React from 'react';
import SafeImage from '../../../components/SafeImage';
import Icon from './Icon';
import { offPercent, rupees } from '../utils/pricing';

export const Price = ({ product }) => (
  <span className="ks-price">
    <strong>{rupees(product.price)}</strong>
    {product.was > 0 && <><s><span className="ks-sr">was </span>{rupees(product.was)}</s><em>{offPercent(product)}% off</em></>}
  </span>
);

export function Stepper({ qty, max, onChange, label }) {
  return (
    <span className="ks-stepper" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" onClick={() => onChange(qty - 1)} aria-label={qty === 1 ? `Remove ${label}` : 'One less'}><Icon name={qty === 1 ? 'trash' : 'minus'} size={15} /></button>
      <span aria-live="polite">{qty}</span>
      <button type="button" onClick={() => onChange(qty + 1)} disabled={qty >= max} aria-label="One more"><Icon name="plus" size={15} /></button>
    </span>
  );
}

/** Small photo row used for related items, wishlist and recently viewed. */
export function MiniRow({ title, products, onPick }) {
  if (!products.length) return null;
  return (
    <section className="ks-mini">
      <h3>{title}</h3>
      <ul>
        {products.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onPick(p)}>
              <SafeImage src={p.images[0]} alt="" loading="lazy" />
              <span>{p.name}</span>
              <b>{rupees(p.price)}</b>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
