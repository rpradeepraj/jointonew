// Theme templates offered in the picker. Colours and fonts live in themes.css
// under [data-template="<id>"]; to add one, add a block there and a line here.
// What visitors see until they pick a theme. Changing it? Also update the
// data-template attribute and theme-color on <html>/<meta> in index.html.
export const DEFAULT_TEMPLATE = 'aurora';

// Set to true to show the palette icon in the headers. While false, everyone
// sees DEFAULT_TEMPLATE and any theme saved earlier is cleared.
export const SHOW_THEME_PICKER = false;

// The original look: styled by style.css itself, and the only one with light + dark.
export const CLASSIC_TEMPLATE = 'default';

export const TEMPLATES = [
  { id: 'aurora', name: 'Aurora Night', desc: 'Forest black, green light' },
  { id: 'default', name: 'Classic', desc: 'Royal blue, light or dark' },
  { id: 'citrus', name: 'Citrus Wave', desc: 'White, yellow and violet' },
  { id: 'neon', name: 'Neon Pulse', desc: 'Black, hot pink and blue' },
  { id: 'walnut', name: 'Walnut & Lilac', desc: 'Warm brown, soft lilac' },
  { id: 'golden', name: 'Golden Hour', desc: 'Bronze, sand and rust' },
  { id: 'plum', name: 'Plum Silk', desc: 'Cool grey, plum and gold' }
];

export const isTemplate = (id) => TEMPLATES.some((t) => t.id === id);
