// Product photos we've checked by hand and stored in public/images/store/<id>.jpg.
// These override whatever image URL the Google Sheet has, so a wrong or broken
// link in the sheet can't show an unrelated picture (cat, egg, shopping bags…).
// To add one: save an 800×600 JPG named after the product id and list the id here.
const VERIFIED_LOCAL_IMAGES = new Set([
  // Google Sheet ids
  'sambar-on',
  'sambar-mix',
  'lady-finger-diced',
  'peeled-ginger',
  'elephant-yam-cut',
  'coconut-grated',
  'mushroom-cut',
  'soup-mix-veggies',
  'avial-mix',
  // Built-in backup list ids
  'sambar-onion-peeled',
  'pumpkin-diced',
  'broccoli-sprouts-mix',
  'drumstick-cut',
  'detox-pack'
]);

export function productImage(id, sheetUrl) {
  return VERIFIED_LOCAL_IMAGES.has(id)
    ? `${import.meta.env.BASE_URL}images/store/${id}.jpg`
    : sheetUrl;
}
