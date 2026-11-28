// Checkout form rules. Each validator returns an error key (translated by the
// caller) or '' when valid. Warnings never block ordering.

export const LIMITS = { name: 50, address: 200, area: 60, notes: 200 };

// Field order = focus order when jumping to the first error.
export const FIELD_ORDER = ['name', 'phone', 'address', 'pincode', 'area', 'notes'];

/** Keep digits only and drop a leading +91 / 91 / 0 so 10 digits remain. */
export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) return digits.slice(2, 12);
  if (digits.length > 10 && digits.startsWith('0')) return digits.slice(1, 11);
  return digits.slice(0, 10);
}

const NAME_RE = /^[\p{L}\p{M} .'-]+$/u; // letters in any script (incl. Tamil), spaces, . ' -

export function validateField(field, customer, orderType) {
  const v = String(customer[field] ?? '').trim();
  switch (field) {
    case 'name':
      if (!v) return 'Please enter your name';
      if (v.length < 2) return 'Name is too short';
      if (v.length > LIMITS.name) return 'Name is too long';
      if (!NAME_RE.test(v)) return 'Use letters only in your name';
      return '';
    case 'phone': {
      const d = normalizePhone(v);
      if (!d) return 'Please enter your mobile number';
      if (d.length !== 10 || !/^[6-9]/.test(d)) return 'Enter a valid 10-digit mobile number';
      if (/^(\d)\1{9}$/.test(d)) return 'Enter a valid 10-digit mobile number';
      return '';
    }
    case 'address':
      if (orderType !== 'delivery') return '';
      if (!v) return 'Please enter your delivery address';
      if (v.length < 10) return 'Add house / flat number and street';
      if (v.length > LIMITS.address) return 'Address is too long';
      return '';
    case 'pincode':
      if (orderType !== 'delivery') return '';
      if (!v) return 'Please enter your pincode';
      if (!/^[1-9]\d{5}$/.test(v)) return 'Pincode must be 6 digits';
      return '';
    case 'area':
      return v.length > LIMITS.area ? 'Area name is too long' : '';
    case 'notes':
      return v.length > LIMITS.notes ? 'Notes are too long' : '';
    default:
      return '';
  }
}

export function validateAll(customer, orderType) {
  const errors = {};
  FIELD_ORDER.forEach((f) => {
    const e = validateField(f, customer, orderType);
    if (e) errors[f] = e;
  });
  return errors;
}

/** Non-blocking hint: we deliver within Chennai (pincodes 600xxx). */
export function pincodeWarning(customer, orderType) {
  const v = String(customer.pincode || '').trim();
  if (orderType !== 'delivery' || !/^[1-9]\d{5}$/.test(v)) return '';
  return v.startsWith('600') ? '' : 'We mainly deliver within Chennai (600xxx). We will confirm on WhatsApp.';
}
