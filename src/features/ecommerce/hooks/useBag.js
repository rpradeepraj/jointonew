import { useCallback, useEffect, useMemo, useState } from 'react';
import { readStored, writeStored } from '../../../utils/storage';
import { totals } from '../utils/pricing';

const array = (v) => (Array.isArray(v) ? v : []);
const keyOf = (l) => `${l.id}|${l.size}|${l.colour}`;

/**
 * The bag stores only what was chosen; names, prices and stock always come from
 * the current sheet, so a saved bag can never order at an old price.
 */
export function useBag(products, coupons) {
  const [items, setItems] = useState(() => array(readStored('kvp_shop_bag', [])));
  const [code, setCode] = useState(() => String(readStored('kvp_shop_coupon', '') || ''));
  useEffect(() => writeStored('kvp_shop_bag', items), [items]);
  useEffect(() => writeStored('kvp_shop_coupon', code), [code]);

  const lines = useMemo(() => {
    const left = {};
    return items.map((it) => {
      const product = products.find((p) => p.id === it.id);
      if (!product || !product.sizes.includes(it.size) || !product.colours.some((c) => c.name === it.colour)) return null;
      const room = left[it.id] ?? product.stock;
      const qty = Math.min(it.qty, room);
      left[it.id] = room - qty;
      return qty > 0 ? { ...it, qty, key: keyOf(it), product } : null;
    }).filter(Boolean);
  }, [items, products]);

  const inBag = useCallback((id) => lines.reduce((n, l) => n + (l.id === id ? l.qty : 0), 0), [lines]);

  /** Adds as many as stock allows; returns how many went in. */
  const add = useCallback((product, size, colour, qty = 1) => {
    const n = Math.min(qty, product.stock - inBag(product.id));
    if (n <= 0) return 0;
    const line = { id: product.id, size, colour, qty: n };
    setItems((prev) => {
      const at = prev.findIndex((p) => keyOf(p) === keyOf(line));
      return at < 0 ? [...prev, line] : prev.map((p, i) => (i === at ? { ...p, qty: p.qty + n } : p));
    });
    return n;
  }, [inBag]);

  const setQty = useCallback((key, qty) => {
    setItems((prev) => (qty <= 0 ? prev.filter((p) => keyOf(p) !== key) : prev.map((p) => (keyOf(p) === key ? { ...p, qty } : p))));
  }, []);
  const clear = useCallback(() => { setItems([]); setCode(''); }, []);
  const sum = useMemo(() => totals(lines, code, coupons), [lines, code, coupons]);

  return { lines, sum, code, setCode, add, setQty, clear, inBag };
}

/** A saved list of product ids (wishlist, recently viewed). */
export function useSavedIds(key, limit = 60) {
  const [ids, setIds] = useState(() => array(readStored(key, [])));
  useEffect(() => writeStored(key, ids), [key, ids]);
  const toggle = useCallback((id) => setIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [id, ...p])), []);
  const push = useCallback((id) => setIds((p) => [id, ...p.filter((x) => x !== id)].slice(0, limit)), [limit]);
  return { ids, toggle, push };
}
