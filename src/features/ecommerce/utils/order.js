import { mapsLink } from '../../product/ecommerce/utils/orderMessage';
import { SHOP } from '../config';
import { rupees } from './pricing';

export function orderNumber(d = new Date()) {
  const two = (n) => String(n).padStart(2, '0');
  return `KVP-${two(d.getDate())}${two(d.getMonth() + 1)}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
}

/** Short note that travels beside the bill picture; the bill itself holds the details. */
export function orderCaption({ sum, customer, number }) {
  const out = [`${SHOP.name} order ${number}`, `Total: ${rupees(sum.total)}`];
  if (customer.location) out.push(`Map: ${mapsLink(customer.location)}`); // a link can't be tapped inside a picture
  return out.join('\n');
}
