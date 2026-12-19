import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import SafeImage from '../../../components/SafeImage';
import { rupees } from '../utils/pricing';
import { forGender } from '../utils/catalog';
import Icon from '../components/Icon';
import Panel from '../components/Panel';
import { findBody, readPhoto, warmUp } from './findBody';
import { dress, study } from './redress';

const START = { width: 0, length: 0 };

/**
 * Shows a shirt or T-shirt on the visitor's own photo.
 * `wearing` = { product, colour }.
 * `me` = { canvas, own, url }, kept in memory by the shop until it is closed.
 */
export default function FittingRoom({ products, wearing, onWear, me, onMe, onAdd, onClose }) {
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fit, setFit] = useState(START);
  const [sizes, setSizes] = useState({});
  const [ask, setAsk] = useState(false);
  const [layered, setLayered] = useState(false);
  const [before, setBefore] = useState(false);
  const mirror = useRef(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const choose = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true); setError('');
    try {
      const canvas = await readPhoto(file);
      const own = study(canvas, await findBody(canvas));
      if (alive.current) { onMe({ canvas, own, url: canvas.toDataURL('image/jpeg', 0.92) }); setFit(START); }
    } catch (err) { if (alive.current) setError(err.message); }
    if (alive.current) setBusy(false);
  };

  const { product, colour } = wearing;
  const hex = product.colours.find((c) => c.name === colour)?.hex || product.colours[0].hex;
  useLayoutEffect(() => {
    if (!me) return;
    const worn = dress(me.canvas, me.own, product, hex, fit);
    const c = mirror.current;
    c.width = worn.canvas.width; c.height = worn.canvas.height;
    c.getContext('2d').drawImage(worn.canvas, 0, 0);
    setLayered(worn.layered);
  }, [me, product, hex, fit]);
  const size = sizes[product.id] || (product.sizes.length === 1 ? product.sizes[0] : '');
  const rack = useMemo(() => products.filter((p) => p.type !== 'shoes').sort((a, b) => forGender(b, product.gender) - forGender(a, product.gender)), [products, product.gender]);

  const add = () => {
    if (!size) { setAsk(true); return; }
    onAdd([[product, size, colour]]);
  };
  const save = () => {
    mirror.current.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'kvp-smart-shop-try-on.jpg';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/jpeg', 0.92);
  };
  const picker = (label, main) => (
    <label className={`ks-btn ${main ? 'ks-btn--main' : ''} ks-file ${busy || (main && !adult) ? 'off' : ''}`}>
      <Icon name="camera" size={18} /> {label}
      <input type="file" accept="image/*" onChange={choose} disabled={busy || (main && !adult)} />
    </label>
  );

  if (!me) {
    return (
      <Panel title="Fitting room" onClose={onClose}>
        <div className="ks-fit-start">
          <div className="ks-mirror" aria-hidden="true"><SafeImage src={product.images[0]} alt="" /></div>
          <p>Add a photo of yourself and see the {product.name} on you.</p>
          <ul>
            <li>Stand straight, facing the camera</li>
            <li>Show at least head to hips, arms at your sides</li>
            <li>Wear a plain, short-sleeved top. Its folds make the new one look real</li>
          </ul>
          <label className="ks-tick"><input type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); if (e.target.checked) warmUp(); }} /> This is a photo of me, and I am 18 or older</label>
          {busy ? <p role="status" className="ks-fit-busy"><span className="ks-hanger" aria-hidden="true" /> Measuring you. The first time can take up to half a minute.</p> : picker('Choose or take a photo', true)}
          {error && <p className="ks-error" role="alert">{error}</p>}
          <p className="ks-hint">Your photo stays on this device. It isn&apos;t uploaded or saved.</p>
        </div>
      </Panel>
    );
  }

  const { width, height } = me.canvas;
  return (
    <Panel title="Fitting room" onClose={onClose} className="ks-looks ks-fitting">
      <div className="ks-fit-stage">
        <div className="ks-fit-photo" style={{ aspectRatio: `${width} / ${height}`, '--ratio': width / height }}>
          <img src={me.url} alt="Your photo" draggable="false" />
          <canvas ref={mirror} role="img" aria-label={`You wearing the ${product.name} in ${colour}`} style={{ opacity: before ? 0 : 1 }} />
          {busy && <div className="ks-fit-wait" role="status">Measuring you</div>}
          <button type="button" className="ks-btn ks-fit-before" aria-pressed={before} onClick={() => setBefore(!before)}>{before ? 'See it on me' : 'See before'}</button>
        </div>
      </div>

      <div className="ks-look-side">
        <ol>
          <li>
            <div className="ks-fit-item">
              <strong>{product.name}</strong>
              <span>{product.stock > 0 ? rupees(product.price) : 'Sold out'}</span>
              <span className="ks-swatches" role="group" aria-label={`Colour of ${product.name}`}>
                {product.colours.map((c) => (
                  <label key={c.name} title={c.name}>
                    <input type="radio" name="ks-fit-colour" checked={c.name === colour} onChange={() => onWear({ product, colour: c.name })} />
                    <span style={{ background: c.hex }}><span className="ks-sr">{c.name}</span></span>
                  </label>
                ))}
              </span>
            </div>
            {product.stock > 0 && (
              <label><span className="ks-sr">Size for {product.name}</span>
                <select value={size} onChange={(e) => setSizes({ ...sizes, [product.id]: e.target.value })} aria-invalid={ask && !size}>
                  <option value="" disabled>Size</option>{product.sizes.map((z) => <option key={z}>{z}</option>)}
                </select>
              </label>
            )}
          </li>
        </ol>
        {ask && !size && <p className="ks-error" role="alert">Choose a size first.</p>}
        <button type="button" className="ks-btn ks-btn--main ks-wide" onClick={add} disabled={product.stock <= 0}><Icon name="bag" size={18} /> {product.stock > 0 ? 'Add to bag' : 'Sold out'}</button>

        <div className="ks-fit-rack">
          <h3>Try another</h3>
          <div className="ks-fit-strip">
            {rack.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === product.id} aria-label={`Try on ${p.name}`} title={p.name}
                onClick={() => { onWear({ product: p, colour: p.colours[0].name }); setAsk(false); }}><SafeImage src={p.images[0]} alt="" loading="lazy" /></button>
            ))}
          </div>
        </div>

        <div className="ks-fit-adjust">
            <label>Looser<input type="range" min="0" max="0.16" step="0.01" value={fit.width} onChange={(e) => setFit({ ...fit, width: +e.target.value })} /></label>
            <label>Longer<input type="range" min="0" max="0.3" step="0.01" value={fit.length} onChange={(e) => setFit({ ...fit, length: +e.target.value })} /></label>
            {layered && <p className="ks-hint">You have long sleeves in this photo, so they show under this top. A photo in short sleeves looks more real.</p>}
        </div>
        <div className="ks-fit-acts">
          {picker('Change photo')}
          <button type="button" className="ks-btn" onClick={save}><Icon name="save" size={18} /> Save picture</button>
        </div>
        {error && <p className="ks-error" role="alert">{error}</p>}
        <p className="ks-hint">A preview of colour and style, not an exact size match. Your photo stays on this device.</p>
      </div>
    </Panel>
  );
}
