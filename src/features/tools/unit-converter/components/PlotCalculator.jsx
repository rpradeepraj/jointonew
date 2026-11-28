import React, { useState } from 'react';
import { AREA_UNITS, LENGTH_UNITS, PLOT_RESULT_UNITS } from '../data/units';
import { formatNumber, parseInput } from '../utils/convert';

const SIDE_UNITS = LENGTH_UNITS.filter((u) => ['m', 'ft', 'yd'].includes(u.id));

export default function PlotCalculator() {
  const [length, setLength] = useState('60');
  const [width, setWidth] = useState('40');
  const [unitId, setUnitId] = useState('ft');

  const unit = SIDE_UNITS.find((u) => u.id === unitId);
  const l = parseInput(length);
  const w = parseInput(width);
  const valid = Number.isFinite(l) && Number.isFinite(w) && l > 0 && w > 0;
  const areaSqm = valid ? l * unit.factor * w * unit.factor : NaN;

  // Proportional plot preview, clamped so very thin plots stay visible.
  const ratio = valid ? Math.min(Math.max(w / l, 0.18), 5.5) : 0.66;
  const boxW = ratio <= 1 ? 220 : 220 / ratio;
  const boxH = ratio <= 1 ? 220 * ratio : 220;

  return (
    <div className="uc-plot">
      <div className="uc-plot-inputs">
        <div className="uc-field">
          <label htmlFor="plot-length">Length</label>
          <input id="plot-length" inputMode="decimal" value={length} onChange={(e) => setLength(e.target.value)} placeholder="0" />
        </div>
        <span className="uc-times" aria-hidden="true">×</span>
        <div className="uc-field">
          <label htmlFor="plot-width">Width</label>
          <input id="plot-width" inputMode="decimal" value={width} onChange={(e) => setWidth(e.target.value)} placeholder="0" />
        </div>
        <div className="uc-segment uc-segment--small" role="radiogroup" aria-label="Side unit">
          {SIDE_UNITS.map((u) => (
            <button
              key={u.id}
              type="button"
              role="radio"
              aria-checked={unitId === u.id}
              className={unitId === u.id ? 'active' : ''}
              onClick={() => setUnitId(u.id)}
            >
              {u.short}
            </button>
          ))}
        </div>
      </div>

      <div className="uc-plot-body">
        <div className="uc-plot-visual" aria-hidden="true">
          <svg viewBox="-20 -10 360 320" width="100%" height="100%">
            <defs>
              <pattern id="plotGrid" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M16 0H0V16" fill="none" style={{ stroke: 'color-mix(in srgb, var(--ink) 9%, transparent)' }} strokeWidth="1" />
              </pattern>
            </defs>
            <rect x="-20" y="-10" width="360" height="320" fill="url(#plotGrid)" />
            <g transform={`translate(${160 - boxW / 2} ${150 - boxH / 2})`}>
              <rect className="uc-plot-rect" width={boxW} height={boxH} rx="6" style={{ fill: 'color-mix(in srgb, var(--color-primary) 12%, transparent)', stroke: 'var(--color-primary)' }} strokeWidth="2" />
              <text x={boxW / 2} y={-10} textAnchor="middle" className="uc-plot-dim">
                {valid ? `${formatNumber(l)} ${unit.short}` : '—'}
              </text>
              <text x={boxW + 10} y={boxH / 2} textAnchor="start" dominantBaseline="middle" className="uc-plot-dim">
                {valid ? `${formatNumber(w)} ${unit.short}` : '—'}
              </text>
            </g>
          </svg>
        </div>

        <div className="uc-plot-results">
          <p className="uc-plot-total-label">Total plot area</p>
          <p className="uc-plot-total">
            {valid ? formatNumber(areaSqm / AREA_UNITS.find((u) => u.id === 'sqft').factor) : '—'}
            <span> sq ft</span>
          </p>
          <div className="uc-plot-grid">
            {PLOT_RESULT_UNITS.filter((id) => id !== 'sqft').map((id) => {
              const u = AREA_UNITS.find((x) => x.id === id);
              return (
                <div key={id} className="uc-plot-cell">
                  <span className="uc-plot-cell-val">{valid ? formatNumber(areaSqm / u.factor) : '—'}</span>
                  <span className="uc-plot-cell-unit">{u.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
