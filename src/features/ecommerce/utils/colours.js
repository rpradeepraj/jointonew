// Colour names the sheet can use. "Name:#hex" also works for anything else.
const NAMED = {
  white: '#f4f2ec', black: '#1d1d20', grey: '#8d9094', gray: '#8d9094', charcoal: '#3b3d42', navy: '#1c2a4d',
  'sky blue': '#a9c8ea', blue: '#2f5fb8', denim: '#48688c', lilac: '#c7b2dd', pink: '#ef9db4', blush: '#f0c4c4',
  red: '#cc1f2d', maroon: '#6e1a26', berry: '#a82a63', olive: '#666b3a', forest: '#4d7566', emerald: '#12755a', green: '#2f8a4e',
  sand: '#d9c4a0', tan: '#b5672f', brown: '#5b3423', yellow: '#efc03c', orange: '#e57a2c', cream: '#efe5cf'
};

export function parseColour(raw) {
  const [label, hex] = raw.split(':').map((s) => s.trim());
  const key = label.toLowerCase();
  const css = key.replace(/\s+/g, ''); // browsers know names like teal or khaki
  const value = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex
    : NAMED[key] || (window.CSS?.supports('color', css) ? css : '') || NAMED[Object.keys(NAMED).find((n) => key.includes(n))] || '#8d9094';
  return { name: label, hex: value };
}
