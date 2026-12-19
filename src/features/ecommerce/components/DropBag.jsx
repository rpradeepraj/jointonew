import React from 'react';
import SafeImage from '../../../components/SafeImage';

/** List view's shopping bag: it pops up, the photos fall in, and it goes away. */
export default function DropBag({ images }) {
  return (
    <div className="ks-dropbag" aria-hidden="true">
      <div className="ks-dropbag-back"><i /></div>
      {images.map((src, i) => <div key={src} className="ks-dropbag-item" style={{ animationDelay: `${260 + i * 170}ms` }}><SafeImage src={src} alt="" /></div>)}
      <div className="ks-dropbag-front"><i /><strong>KVP</strong><span>Smart Shop</span></div>
    </div>
  );
}
