import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { readStored, writeStored } from '../../../utils/storage';
import { SHOP, TYPES } from '../config';
import { loadShop } from '../services/shopSheet';
import { useBag, useSavedIds } from '../hooks/useBag';
import { play, setSound } from '../utils/sound';
import ShopHeader from './ShopHeader';
import ShelfList from './ShelfList';
import WalkDock from './WalkDock';
import ProductPanel from './ProductPanel';
import BagPanel from './BagPanel';
import BillingCounter from './BillingCounter';
import LooksView from './LooksView';
import DropBag from './DropBag';
import Panel from './Panel';
import { MiniRow } from './Bits';
import '../shop.css';

// The fitting room (and its body detector) loads only when someone opens it.
const FittingRoom = lazy(() => import('../tryon/FittingRoom'));
const Store3D = lazy(() => import('../store3d/Store3D'));

const NONE = [];
const prefersCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function hasWebGL() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

class Guard extends React.Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(err) { console.warn('Walk-in view failed, showing the list', err); this.props.onFail(); }
  render() { return this.state.broken ? null : this.props.children; }
}

export default function ShopView({ onBack }) {
  const [shop, setShop] = useState(null);
  const [error, setError] = useState('');
  const [calm] = useState(prefersCalm);
  const [can3D, setCan3D] = useState(hasWebGL);
  const [view, setView] = useState(() => (hasWebGL() && !prefersCalm() && readStored('kvp_shop_view', '3d') === '3d' ? '3d' : 'list'));
  const [ready3D, setReady3D] = useState(false);
  const [entered, setEntered] = useState(false);
  const [place, setPlace] = useState({ place: 'outside', mode: 'walk', side: -1 });
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(null); // 'bag' | 'wish' | 'counter' | { look } | 'try'
  const [picked, setPicked] = useState(null); // { product, colour }
  const [drop, setDrop] = useState(false);
  const [dropping, setDropping] = useState(null); // { id, images } for the pop-up bag
  const [wearing, setWearing] = useState(null); // { product, colour } in the fitting room
  const [me, setMe] = useState(null); // the visitor's photo, in memory only
  const dropTimer = useRef(0);
  const [customer, setCustomer] = useState(null);
  const [toast, setToast] = useState(null);
  const [sound, setSoundOn] = useState(false);
  const controls = useRef(null);
  const timers = useRef([]);
  const products = shop?.products || NONE;
  const looks = shop?.looks || NONE;
  const coupons = shop?.coupons || NONE;
  const bag = useBag(products, coupons);
  const wish = useSavedIds('kvp_shop_wish');
  const recent = useSavedIds('kvp_shop_recent', 8);
  const is3D = view === '3d';

  const load = useCallback(() => {
    setError('');
    loadShop().then(setShop).catch((e) => setError(e.message || 'The sheet could not be opened'));
  }, []);
  useEffect(load, [load]);
  useEffect(() => { window.scrollTo(0, 0); const list = timers.current; return () => list.forEach(clearTimeout); }, []);

  // Shop signs are drawn on canvas, so wait for their font first.
  useEffect(() => {
    let live = true;
    const go = () => live && setReady3D(true);
    Promise.race([document.fonts.load("600 40px 'Bodoni Moda'"), new Promise((r) => setTimeout(r, 1500))]).then(go, go);
    return () => { live = false; };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('ks-lock', is3D || !!open || !!picked);
    return () => document.documentElement.classList.remove('ks-lock');
  }, [is3D, open, picked]);

  const pushRecent = recent.push;
  const pick = useCallback((product, colour) => {
    play.pick();
    clearTimeout(dropTimer.current);
    setDrop(false);
    setOpen(null);
    setPicked({ product, colour: product.colours.some((c) => c.name === colour) ? colour : product.colours[0].name });
    pushRecent(product.id);
  }, [pushRecent]);
  const find = useCallback((product) => {
    setEntered(true);
    controls.current?.visitProduct(product.id);
    pick(product);
  }, [pick]);

  // A shared link (?item=id) opens straight on that product.
  const linked = useRef(new URLSearchParams(window.location.search).get('item'));
  useEffect(() => {
    if (!shop || !linked.current || (is3D && !ready3D)) return undefined;
    const product = products.find((p) => p.id === linked.current);
    const t = setTimeout(() => {
      linked.current = null;
      const q = new URLSearchParams(window.location.search);
      q.delete('item');
      window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
      if (product) find(product);
    }, is3D ? 900 : 0);
    return () => clearTimeout(t);
  }, [shop, products, is3D, ready3D, find]);

  const say = (text) => {
    const id = Date.now();
    setToast({ id, text });
    timers.current.push(setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2600));
  };
  // A bag pops up and the photos fall in (list view, and several items at once).
  const popBag = (items) => {
    if (calm) return;
    const id = Date.now();
    setDropping({ id, images: items.map((p) => p.images[0]) });
    timers.current.push(setTimeout(() => setDropping((d) => (d?.id === id ? null : d)), 1500 + items.length * 170));
  };
  const add = (product, size, colour) => {
    if (!bag.add(product, size, colour)) { say('No more in stock'); return; }
    if (is3D) {
      setDrop(true);
      dropTimer.current = setTimeout(() => { play.bag(); setPicked(null); setDrop(false); }, 850);
      timers.current.push(dropTimer.current);
    } else { play.bag(); setPicked(null); popBag([product]); }
    say(`${product.name} is in your bag`);
  };
  const addMany = (items) => {
    const went = items.filter(([p, size, colour]) => bag.add(p, size, colour) > 0);
    if (!went.length) { say('Those are already in your bag, with no more in stock'); return; }
    play.bag();
    setOpen(null);
    popBag(went.map(([p]) => p));
    say(went.length < items.length ? `${went.length} of ${items.length} pieces added. The rest are out of stock.` : went.length > 1 ? 'All of it is in your bag' : `${went[0][0].name} is in your bag`);
  };

  const tryOn = (item) => { setWearing(item); setPicked(null); setOpen('try'); };

  const enter = () => { play.door(); setEntered(true); controls.current?.enter(); };
  const switchView = (v) => { setView(v); setPicked(null); setEntered(false); setPlace({ place: 'outside', mode: 'walk', side: -1 }); writeStored('kvp_shop_view', v); };
  const fail3D = useCallback(() => { setCan3D(false); setView('list'); setPicked(null); }, []);

  useEffect(() => {
    if (!is3D || !entered || open || picked) return undefined;
    const key = (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !controls.current) return;
      const c = controls.current, wall = place.mode === 'wall';
      const act = { ArrowUp: () => (wall ? c.ahead() : c.step(1)), ArrowDown: () => (wall ? c.ahead() : c.step(-1)), ArrowLeft: () => (wall ? c.step(-1) : c.face(-1)), ArrowRight: () => (wall ? c.step(1) : c.face(1)) }[e.key];
      if (act) { e.preventDefault(); act(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [is3D, entered, open, picked, place.mode]);

  // The order you would meet things walking through the shop.
  const inOrder = useMemo(() => {
    const type = (p) => (TYPES.findIndex((t) => t.id === p.type) + 1 || 99);
    return products.map((p, i) => [p, type(p) * 1e5 + (p.gender === 'women') * 1e4 + i]).sort((a, b) => a[1] - b[1]).map(([p]) => p);
  }, [products]);
  const beside = (step) => {
    const i = inOrder.findIndex((p) => p.id === picked.product.id);
    (is3D ? find : pick)(inOrder[(i + step + inOrder.length) % inOrder.length]);
  };

  const held = useMemo(() => (picked ? {
    product: picked.product, drop, colourName: picked.colour, colour: picked.product.colours.find((c) => c.name === picked.colour)?.hex
  } : null), [picked, drop]);

  if (error) {
    return (
      <div className="ks ks-centre">
        <h1>{SHOP.name}</h1>
        <p>The shelves couldn&apos;t be loaded. {error}.</p>
        <button type="button" className="ks-btn ks-btn--main" onClick={load}>Try again</button>
        <button type="button" className="ks-btn" onClick={onBack}>Leave the shop</button>
      </div>
    );
  }
  const waiting = <div className="ks-centre ks-opening" role="status"><span className="ks-hanger" aria-hidden="true" /><p>Opening the shop</p></div>;

  return (
    <div className={`ks ${is3D ? 'ks--3d' : ''}`}>
      <ShopHeader
        products={products} term={term} onTerm={setTerm} onPick={is3D ? find : pick} view={view} onView={switchView} can3D={can3D}
        sound={sound} onSound={() => { setSound(!sound); setSoundOn(!sound); }}
        wishCount={products.filter((p) => wish.ids.includes(p.id)).length} onWish={() => { setPicked(null); setOpen('wish'); }}
        count={bag.sum.count} onBag={() => { setPicked(null); setOpen('bag'); }} onBack={onBack}
      />

      {!shop || (is3D && !ready3D) ? waiting : is3D ? (
        <>
          <Guard onFail={fail3D}>
            <Suspense fallback={waiting}>
              <Store3D
                products={products} looks={looks} controls={controls} held={held} paused={!!open?.look || open === 'try'} bag={bag.lines} showBag={entered && !picked && !open && !dropping} onBag={() => setOpen('bag')}
                onPick={pick} onLook={(look) => setOpen({ look })} onCounter={() => setOpen('bag')} onPlace={setPlace} onFail={fail3D}
              />
            </Suspense>
          </Guard>
          {!entered && (
            <div className="ks-welcome">
              <p>Walk in, take things off the rail, and pay at the counter.</p>
              <button type="button" className="ks-btn ks-btn--main" onClick={enter}>Walk in</button>
            </div>
          )}
          {entered && !picked && !open && (
            <>
              <WalkDock place={place} controls={controls} products={products} hasLooks={looks.length > 0} />
              {place.place === 'looks' && place.mode === 'walk' && <button type="button" className="ks-btn ks-btn--main ks-here" onClick={() => setOpen({ look: looks[0].id })}>Try the look</button>}
              {place.place === 'counter' && <button type="button" className="ks-btn ks-btn--main ks-here" onClick={() => setOpen('bag')}>{bag.sum.count ? 'Put your bag on the counter' : 'Open your bag'}</button>}
            </>
          )}
        </>
      ) : (
        <ShelfList products={products} looks={looks} term={term} onTerm={setTerm} wish={wish.ids} onWish={wish.toggle} onPick={pick} onLooks={() => setOpen({ look: looks[0].id })} />
      )}

      {shop?.source === 'saved' && <p className="ks-notice" role="status">Showing the last saved prices. The shop will confirm them.</p>}

      {is3D && picked && !drop && <p className="ks-turn">{picked.product.type === 'shoes' ? 'Drag to turn. Drag up to see the sole.' : 'Drag to turn it around.'}</p>}
      {picked && !drop && (
        <ProductPanel
          product={picked.product} onBeside={beside} position={[inOrder.findIndex((p) => p.id === picked.product.id) + 1, inOrder.length]} products={products} colour={picked.colour} see={is3D}
          recent={recent.ids.filter((id) => id !== picked.product.id).map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 4)}
          onColour={(colour) => setPicked((p) => ({ ...p, colour }))} inBag={bag.inBag(picked.product.id)}
          wished={wish.ids.includes(picked.product.id)} onWish={() => wish.toggle(picked.product.id)}
          onAdd={add} onTry={tryOn} onPick={is3D ? find : pick} onClose={() => setPicked(null)}
        />
      )}
      {open === 'bag' && <BagPanel bag={bag} coupons={coupons} onClose={() => setOpen(null)} onBrowse={() => setOpen(null)} onPay={(c) => { setCustomer(c); controls.current?.counter(); setOpen('counter'); }} />}
      {open === 'counter' && bag.lines.length > 0 && <BillingCounter bag={bag} customer={customer} calm={calm} onClose={() => setOpen(null)} onDone={() => { bag.clear(); setOpen(null); say('Thank you for shopping with us'); }} />}
      {open?.look && <LooksView looks={looks} products={products} startId={open.look} onAdd={addMany} onTry={tryOn} onPick={is3D ? find : pick} onClose={() => setOpen(null)} />}
      {open === 'try' && (
        <Suspense fallback={null}>
          <FittingRoom products={products} wearing={wearing} onWear={setWearing} me={me} onMe={setMe} onAdd={addMany} onClose={() => setOpen(null)} />
        </Suspense>
      )}
      {dropping && <DropBag key={dropping.id} images={dropping.images} />}
      {open === 'wish' && (
        <Panel title="Wishlist" onClose={() => setOpen(null)}>
          {wish.ids.some((id) => products.some((p) => p.id === id))
            ? <MiniRow title="Saved for later" products={wish.ids.map((id) => products.find((p) => p.id === id)).filter(Boolean)} onPick={is3D ? find : pick} />
            : <div className="ks-empty"><span className="ks-empty-bag"><Heart /></span><p>Nothing saved yet. Tap the heart on an item to keep it here.</p></div>}
          <MiniRow title="You looked at" products={recent.ids.map((id) => products.find((p) => p.id === id)).filter(Boolean)} onPick={is3D ? find : pick} />
        </Panel>
      )}

      <div className="ks-toast" aria-live="polite">{toast && <p key={toast.id}>{toast.text}</p>}</div>
    </div>
  );
}

const Heart = () => <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M19 14c1.5-1.500 3-3.200 3-5.500A5.500 5.500 0 0 0 16.500 3c-1.800 0-3 .5-4.500 2-1.500-1.500-2.700-2-4.500-2A5.500 5.500 0 0 0 2 8.500c0 2.300 1.500 4 3 5.500l7 7Z" /></svg>;
