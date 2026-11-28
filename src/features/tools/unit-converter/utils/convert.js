export function convert(value, fromUnit, toUnit) {
  if (!fromUnit || !toUnit || !Number.isFinite(value)) return NaN;
  return (value * fromUnit.factor) / toUnit.factor;
}

/** Parses user input; accepts "1,00,000" and "1 000.5". Empty → NaN. */
export function parseInput(raw) {
  if (raw === null || raw === undefined) return NaN;
  const cleaned = String(raw).replace(/[,\s]/g, '');
  if (cleaned === '' || cleaned === '.' || cleaned === '-') return NaN;
  return Number(cleaned);
}

const groupFmt = (opts) => new Intl.NumberFormat('en-IN', opts);
const fmtLarge = groupFmt({ maximumFractionDigits: 4 });
const fmtSmall = groupFmt({ maximumSignificantDigits: 6 });

/** Indian digit grouping (1,00,000), sensible precision, scientific for extremes. */
export function formatNumber(n) {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 1e-6) {
    return n.toExponential(4).replace(/\.?0+e/, 'e');
  }
  return abs >= 1 ? fmtLarge.format(n) : fmtSmall.format(n);
}

/** Plain digits (no grouping) for copying into other apps. */
export function plainNumber(n) {
  if (!Number.isFinite(n)) return '';
  return String(Number(n.toPrecision(12)));
}
