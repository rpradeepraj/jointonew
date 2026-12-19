import React, { useEffect, useMemo, useRef, useState } from 'react';
import SafeImage from '../../../components/SafeImage';
import { whatsappOrderUrl } from '../../product/ecommerce/utils/orderMessage';
import { SHOP } from '../config';
import { orderCaption, orderNumber } from '../utils/order';
import { drawBill, saveBill } from '../utils/billImage';
import { rupees } from '../utils/pricing';
import { play } from '../utils/sound';
import Icon from './Icon';
import Panel from './Panel';

/** Items pass the scanner one by one, the bill prints, then the bill goes to WhatsApp as a picture.
 * A web page can open a chat but can't attach a file to it, so the picture is copied for pasting. */
export default function BillingCounter({ bag, customer, calm, onClose, onDone }) {
  const { lines, sum } = bag;
  const number = useMemo(() => orderNumber(), []);
  const date = useMemo(() => new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }), []);
  const [scanned, setScanned] = useState(calm ? lines.length : 0);
  const [sent, setSent] = useState(''); // '' | 'copied' | 'saved'
  const [bill, setBill] = useState(null); // { blob, url }
  const [failed, setFailed] = useState(false);
  const done = scanned >= lines.length;
  const touch = useMemo(() => window.matchMedia('(pointer: coarse)').matches, []);
  const next = useRef(null);
  useEffect(() => { if (done) next.current?.scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' }); }, [done, sent, calm]);
  const pace = Math.max(380, Math.min(950, 5200 / lines.length));

  useEffect(() => {
    if (done) return undefined;
    const t = setTimeout(() => { play.scan(); setScanned((n) => n + 1); }, pace);
    return () => clearTimeout(t);
  }, [scanned, done, pace]);

  // Drawn ahead of the tap: browsers only allow copying straight after one.
  useEffect(() => {
    let live = true, url = '';
    setBill(null); setFailed(false);
    drawBill({ lines, sum, customer, number, date }).then((blob) => {
      if (!live) return;
      url = URL.createObjectURL(blob);
      setBill({ blob, url });
    }).catch((e) => { console.warn(e); if (live) setFailed(true); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [lines, sum, customer, number, date]);

  const chat = whatsappOrderUrl(orderCaption({ sum, customer, number }));
  const file = useMemo(() => (bill ? new File([bill.blob], `${number}.png`, { type: 'image/png' }) : null), [bill, number]);
  const canShare = !!file && !!navigator.canShare?.({ files: [file] });

  const send = async () => {
    let how = 'copied';
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': bill.blob })]);
    } catch { saveBill(bill.blob, number); how = 'saved'; }
    window.open(chat, '_blank', 'noopener,noreferrer');
    setSent(how);
  };
  const share = async () => {
    try { await navigator.share({ files: [file], title: `${SHOP.name} bill` }); } catch { /* closed the share sheet */ }
  };

  return (
    <Panel title="Billing counter" onClose={onClose} className="ks-till">
      <div className="ks-belt" aria-hidden="true">
        <div className="ks-scanner"><i /></div>
        {!done && <div className="ks-belt-item" key={scanned} style={{ animationDuration: `${pace}ms` }}><SafeImage src={lines[scanned].product.images[0]} alt="" /></div>}
        {done && <div className="ks-belt-done"><Icon name="check" size={26} /> {sum.count} {sum.count === 1 ? 'item' : 'items'} packed</div>}
      </div>

      <div className="ks-printer" aria-hidden="true" />
      <div className="ks-bill">
        <h3>{SHOP.name}</h3>
        <p>{number}<br />{date}</p>
        <ol aria-live="polite">
          {lines.slice(0, scanned).map((l) => (
            <li key={l.key}><span>{l.product.name}<small>{l.size}, {l.colour} × {l.qty}</small></span><b>{rupees(l.product.price * l.qty)}</b></li>
          ))}
        </ol>
        {done && (
          <dl>
            {sum.coupon && <><div><dt>Subtotal</dt><dd>{rupees(sum.subtotal)}</dd></div><div><dt>{sum.coupon.code}</dt><dd>−{rupees(sum.discount)}</dd></div></>}
            <div className="ks-bill-total"><dt>Total</dt><dd>{rupees(sum.total)}</dd></div>
            {sum.saved + sum.discount > 0 && <div><dt>You saved</dt><dd>{rupees(sum.saved + sum.discount)}</dd></div>}
          </dl>
        )}
        {done && <p className="ks-bill-to">Deliver to {customer.name}, {customer.phone}</p>}
      </div>

      {done && !sent && (
        <div className="ks-till-act" ref={next}>
          <button type="button" className="ks-btn ks-btn--main ks-wide" onClick={send} disabled={!bill}><Icon name="send" size={18} /> {bill || failed ? 'Send bill on WhatsApp' : 'Printing your bill'}</button>
          {failed
            ? <p className="ks-error" role="alert">The bill picture couldn&apos;t be made. Close the counter and try again.</p>
            : <p className="ks-hint">This copies your bill as a picture and opens our chat. Paste it there and press send.</p>}
        </div>
      )}
      {sent && bill && (
        <div className="ks-till-act" role="status" ref={next}>
          <div className="ks-sendhelp">
            <img src={bill.url} alt="Your bill" />
            <ol>
              {sent === 'copied'
                ? <><li>{touch ? 'In the WhatsApp chat, press and hold the message box' : 'In the WhatsApp chat, click the message box'}</li><li>{touch ? <>Choose <strong>Paste</strong></> : <>Press <strong>{/Mac/.test(navigator.platform) ? '⌘ V' : 'Ctrl + V'}</strong></>}. Your bill appears.</li></>
                : <><li>In the WhatsApp chat, tap the attach button</li><li>Pick the bill picture, just saved to this device</li></>}
              <li>Press <strong>Send</strong>. The shop then has your order.</li>
            </ol>
          </div>
          <button type="button" className="ks-btn ks-btn--main ks-wide" onClick={onDone}>I sent it, empty my bag</button>
          <div className="ks-fit-acts">
            <button type="button" className="ks-btn" onClick={send}>Open chat again</button>
            {sent === 'copied' && <button type="button" className="ks-btn" onClick={() => saveBill(bill.blob, number)}><Icon name="save" size={18} /> Save bill</button>}
            {canShare && <button type="button" className="ks-btn" onClick={share}><Icon name="share" size={18} /> Share bill</button>}
          </div>
        </div>
      )}
    </Panel>
  );
}
