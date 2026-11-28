// Every unit stores one factor to its base unit (sq m for area, m for length).
// Converting = value × from.factor ÷ to.factor, so each unit needs only one number.

export const AREA_UNITS = [
  // Metric
  { id: 'sqmm', name: 'Square Millimetre', short: 'mm²', group: 'Metric', factor: 1e-6 },
  { id: 'sqcm', name: 'Square Centimetre', short: 'cm²', group: 'Metric', factor: 1e-4 },
  { id: 'sqm', name: 'Square Metre', short: 'm²', group: 'Metric', factor: 1 },
  { id: 'are', name: 'Are', short: 'a', group: 'Metric', factor: 100 },
  { id: 'hectare', name: 'Hectare', short: 'ha', group: 'Metric', factor: 10000 },
  { id: 'sqkm', name: 'Square Kilometre', short: 'km²', group: 'Metric', factor: 1e6 },
  // Imperial / US
  { id: 'sqin', name: 'Square Inch', short: 'sq in', group: 'Imperial', factor: 0.00064516 },
  { id: 'sqft', name: 'Square Feet', short: 'sq ft', group: 'Imperial', factor: 0.09290304 },
  { id: 'sqyd', name: 'Square Yard (Gaj)', short: 'sq yd', group: 'Imperial', factor: 0.83612736 },
  { id: 'acre', name: 'Acre', short: 'ac', group: 'Imperial', factor: 4046.8564224 },
  { id: 'sqmi', name: 'Square Mile', short: 'sq mi', group: 'Imperial', factor: 2589988.110336 },
  // Indian land units
  { id: 'cent', name: 'Cent', short: 'cent', group: 'Indian Land', factor: 40.468564224, note: '435.6 sq ft · 1/100 acre' },
  { id: 'ground', name: 'Ground', short: 'ground', group: 'Indian Land', factor: 222.967296, note: '2,400 sq ft · Tamil Nadu' },
  { id: 'guntha', name: 'Guntha', short: 'guntha', group: 'Indian Land', factor: 101.17141056, note: '121 sq yd · 1/40 acre' },
  { id: 'ankanam', name: 'Ankanam', short: 'ankanam', group: 'Indian Land', factor: 6.68901888, note: '72 sq ft · Andhra / Telangana' },
  { id: 'marla', name: 'Marla', short: 'marla', group: 'Indian Land', factor: 25.29285264, note: '272.25 sq ft · varies by region' },
  { id: 'kanal', name: 'Kanal', short: 'kanal', group: 'Indian Land', factor: 505.8570528, note: '20 marla · varies by region' }
];

export const LENGTH_UNITS = [
  { id: 'mm', name: 'Millimetre', short: 'mm', group: 'Metric', factor: 0.001 },
  { id: 'cm', name: 'Centimetre', short: 'cm', group: 'Metric', factor: 0.01 },
  { id: 'm', name: 'Metre', short: 'm', group: 'Metric', factor: 1 },
  { id: 'km', name: 'Kilometre', short: 'km', group: 'Metric', factor: 1000 },
  { id: 'in', name: 'Inch', short: 'in', group: 'Imperial', factor: 0.0254 },
  { id: 'ft', name: 'Feet', short: 'ft', group: 'Imperial', factor: 0.3048 },
  { id: 'yd', name: 'Yard', short: 'yd', group: 'Imperial', factor: 0.9144 },
  { id: 'mi', name: 'Mile', short: 'mi', group: 'Imperial', factor: 1609.344 },
  { id: 'nmi', name: 'Nautical Mile', short: 'NM', group: 'Imperial', factor: 1852 }
];

export const MODES = {
  area: { id: 'area', label: 'Area', units: AREA_UNITS, defaults: { from: 'sqft', to: 'sqm' } },
  length: { id: 'length', label: 'Length', units: LENGTH_UNITS, defaults: { from: 'm', to: 'ft' } }
};

// 30 most-searched conversions, shown as quick links.
export const POPULAR_PAIRS = [
  ['area', 'sqft', 'sqm'], ['area', 'sqm', 'sqft'],
  ['area', 'cent', 'sqft'], ['area', 'sqft', 'cent'],
  ['area', 'ground', 'sqft'], ['area', 'sqft', 'ground'],
  ['area', 'acre', 'cent'], ['area', 'cent', 'acre'],
  ['area', 'acre', 'sqft'], ['area', 'sqft', 'acre'],
  ['area', 'hectare', 'acre'], ['area', 'acre', 'hectare'],
  ['area', 'sqyd', 'sqft'], ['area', 'sqft', 'sqyd'],
  ['area', 'cent', 'sqm'], ['area', 'sqm', 'cent'],
  ['area', 'ground', 'cent'], ['area', 'cent', 'ground'],
  ['area', 'guntha', 'sqft'], ['area', 'ankanam', 'sqft'],
  ['area', 'sqm', 'sqyd'], ['area', 'sqkm', 'sqmi'],
  ['area', 'acre', 'sqm'], ['area', 'ground', 'sqm'],
  ['length', 'm', 'ft'], ['length', 'ft', 'm'],
  ['length', 'cm', 'in'], ['length', 'in', 'cm'],
  ['length', 'km', 'mi'], ['length', 'mi', 'km']
];

// Units shown as results in the plot-area calculator.
export const PLOT_RESULT_UNITS = ['sqft', 'sqm', 'cent', 'ground', 'sqyd', 'acre', 'guntha', 'hectare'];

export function findUnit(mode, id) {
  return MODES[mode]?.units.find((u) => u.id === id);
}
