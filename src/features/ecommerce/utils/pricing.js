export const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export const offPercent = (p) => (p.was ? Math.round((1 - p.price / p.was) * 100) : 0);

/** Last valid moment of an expiry written as 2026-12-31 or 31/12/2026; null when unreadable. */
export function expiryEnd(text) {
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dmy = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : dmy ? [dmy[3], dmy[2], dmy[1]] : [];
  return y ? new Date(+y, +m - 1, +d, 23, 59, 59) : null;
}

/** Checks a typed code. → { coupon } or { error } */
export function findCoupon(code, coupons, subtotal, now = new Date()) {
  const coupon = coupons.find((c) => c.code === code.trim().toUpperCase());
  if (!coupon) return { error: "That code isn't valid. Check the spelling." };
  if (coupon.expiry) {
    const end = expiryEnd(coupon.expiry);
    if (!end || end < now) return { error: 'That code has expired.' };
  }
  if (subtotal < coupon.minOrder) return { error: `Add ${rupees(coupon.minOrder - subtotal)} more to use ${coupon.code}.` };
  return { coupon };
}

export function totals(lines, couponCode, coupons) {
  const subtotal = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
  const saved = lines.reduce((n, l) => n + (l.product.was ? l.product.was - l.product.price : 0) * l.qty, 0);
  const check = couponCode ? findCoupon(couponCode, coupons, subtotal) : {};
  const c = check.coupon;
  const discount = c ? Math.min(subtotal, Math.round(c.percent ? (subtotal * c.percent) / 100 : c.amount)) : 0;
  return { subtotal, saved, discount, coupon: c || null, couponError: check.error || '', total: subtotal - discount, count: lines.reduce((n, l) => n + l.qty, 0) };
}
