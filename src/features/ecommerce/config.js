// KVP Smart Shop — owner settings.

export const SHOP = {
  name: 'KVP Smart Shop',
  // Paste your Google Sheet ID here (the long code in its link). Until then the
  // shop runs on the sample products in data/sampleCatalog.js.
  // Share the sheet as "Anyone with the link can view".
  spreadsheetId: '',
  tabs: { products: 'Products', looks: 'Looks', coupons: 'Coupons' }
};

export const TYPES = [
  { id: 'shirt', label: 'Shirts' },
  { id: 'tshirt', label: 'T-Shirts' },
  { id: 'shoes', label: 'Shoes' }
];

export const typeLabel = (id) => TYPES.find((t) => t.id === id)?.label || 'More';
