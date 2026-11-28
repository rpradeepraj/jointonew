export const WHATSAPP_NUMBER = '918428402482';
export const MIN_DELIVERY_ORDER = 199;

export const DELIVERY_SLOTS = [
  { id: 'morning', label: 'Morning (7 AM – 10 AM)' },
  { id: 'evening', label: 'Evening (5 PM – 8 PM)' }
];

export function mapsLink({ lat, lng }) {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

export function cartSubtotal(items) {
  return items.reduce((acc, item) => acc + item.price * item.quantity, 0);
}

/**
 * Builds the WhatsApp order text. Always uses the English product names
 * stored in the cart, so the shop receives a consistent message whatever
 * language the customer browsed in.
 */
export function buildOrderMessage(items, customer, orderType) {
  const subtotal = cartSubtotal(items);
  const slot = DELIVERY_SLOTS.find((s) => s.id === customer.slot);
  const lines = [
    '*VEGETABLES ONLINE MART - NEW ORDER*',
    '==================================',
    ''
  ];

  items.forEach((item, index) => {
    lines.push(
      `${index + 1}. *${item.name}* — ${item.size}`,
      `   ${item.quantity} × ₹${item.price} = ₹${item.price * item.quantity}`
    );
  });

  lines.push(
    '',
    '==================================',
    `*Grand Total:* ₹${subtotal}`,
    `*Order Type:* ${orderType === 'delivery' ? 'Home Delivery' : 'Self Pick-Up'}`,
    '',
    '*Customer Details*',
    `Name: ${customer.name}`,
    `Phone: ${customer.phone}`
  );

  if (orderType === 'delivery') {
    lines.push(`Address: ${customer.address}`);
    if (customer.area) lines.push(`Area: ${customer.area}`);
    if (customer.pincode) lines.push(`Pincode: ${customer.pincode}`);
    if (customer.location) lines.push(`📍 Location: ${mapsLink(customer.location)}`);
  }
  if (slot) lines.push(`Preferred Slot: ${slot.label}`);
  if (customer.notes) lines.push(`Notes: ${customer.notes}`);

  lines.push('', 'Please confirm availability and share payment details. Thank you!');
  return lines.join('\n');
}

export function whatsappOrderUrl(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
