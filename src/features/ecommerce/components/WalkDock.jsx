import React from 'react';
import { TYPES } from '../config';
import Icon from './Icon';

/** Floor guide: pick a section, or walk with the arrows. */
export default function WalkDock({ place, controls, products, hasLooks }) {
  const go = (fn) => () => controls.current && fn(controls.current);
  const types = TYPES.filter((t) => products.some((p) => p.type === t.id));
  const wall = place.mode === 'wall';
  return (
    <div className="ks-dock">
      <div className="ks-walk">
        <button type="button" onClick={go((c) => c.step(-1))} aria-label={wall ? 'Previous item' : 'Walk back'}><Icon name={wall ? 'back' : 'down'} /></button>
        <div className="ks-sides" role="group" aria-label="Side of the shop">
          <button type="button" aria-pressed={wall && place.side < 0} onClick={go((c) => c.face(-1))}>Men</button>
          <button type="button" aria-pressed={wall && place.side > 0} onClick={go((c) => c.face(1))}>Women</button>
        </div>
        <button type="button" onClick={go((c) => c.step(1))} aria-label={wall ? 'Next item' : 'Walk ahead'}><Icon name={wall ? 'next' : 'up'} /></button>
      </div>
      <div className="ks-stops" role="group" aria-label="Walk to a section">
        {types.map((t) => <button key={t.id} type="button" aria-current={place.place === t.id} onClick={go((c) => c.visit(t.id))}>{t.label}</button>)}
        {hasLooks && <button type="button" aria-current={place.place === 'looks'} onClick={go((c) => c.looks())}>Looks</button>}
        <button type="button" aria-current={place.place === 'counter'} onClick={go((c) => c.counter())}>Counter</button>
      </div>
    </div>
  );
}
