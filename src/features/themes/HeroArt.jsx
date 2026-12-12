import React from 'react';
import { useTheme } from '../../hooks/useTheme';

// A silk ribbon: many fine lines blended between two curves. Where the curves
// cross, the ribbon appears to twist. Curves are flat [x, y, ...] lists: a start
// point followed by cubic Bézier triples.
function ribbon(from, to, count = 46) {
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const p = from.map((v, k) => Math.round(v + (to[k] - v) * t));
    let d = `M${p[0]} ${p[1]}`;
    for (let k = 2; k < p.length; k += 6) d += `C${p.slice(k, k + 6).join(' ')}`;
    return { d, t };
  });
}

const RIBBONS = {
  plum: [
    { a: 'var(--art-1)', b: 'var(--art-2)', lines: ribbon(
      [-60, 800, 220, 690, 430, 770, 680, 620, 910, 480, 850, 230, 1100, 120, 1260, 50, 1390, 100, 1520, 20],
      [-60, 880, 270, 850, 500, 600, 730, 690, 1000, 790, 1000, 390, 1190, 280, 1310, 210, 1410, 250, 1520, 170]) },
    { a: 'var(--art-2)', b: 'var(--art-3)', lines: ribbon(
      [-60, 850, 300, 780, 420, 640, 640, 700, 900, 770, 930, 330, 1150, 210, 1290, 130, 1380, 190, 1520, 110],
      [-60, 780, 190, 800, 480, 800, 760, 600, 930, 480, 1010, 470, 1080, 130, 1180, -30, 1370, 60, 1520, 60]) }
  ],
  citrus: [
    { a: 'var(--art-1)', b: 'var(--art-2)', lines: ribbon(
      [-60, 640, 260, 840, 470, 520, 760, 560, 1020, 600, 1180, 420, 1520, 120],
      [-60, 700, 300, 800, 520, 690, 800, 660, 1080, 630, 1260, 360, 1520, 300]) },
    { a: 'var(--art-3)', b: 'var(--art-2)', lines: ribbon(
      [-60, 780, 240, 560, 500, 480, 740, 620, 1000, 770, 1250, 560, 1520, 420],
      [-60, 740, 280, 700, 480, 600, 780, 700, 1040, 780, 1240, 470, 1520, 340]) }
  ],
  walnut: [
    { a: 'var(--art-1)', b: 'var(--art-2)', lines: ribbon(
      [-60, 520, 160, 400, 300, 520, 560, 600, 850, 690, 960, 190, 1240, 110, 1360, 80, 1430, 110, 1520, 150],
      [-60, 640, 170, 430, 330, 640, 600, 660, 920, 690, 1030, 420, 1250, 260, 1370, 180, 1440, 230, 1520, 290]) }
  ],
  neon: [
    { a: 'var(--art-1)', b: 'var(--art-2)', lines: ribbon(
      [820, -60, 1500, 40, 1560, 560, 1080, 900],
      [980, -60, 1180, 120, 1420, 520, 1520, 900], 30) },
    { a: 'var(--art-3)', b: 'var(--art-2)', lines: ribbon(
      [700, 900, 860, 620, 1120, 700, 1520, 420],
      [560, 900, 900, 780, 1240, 840, 1520, 640], 24) }
  ]
};

/** Decorative hero backdrop for the theme templates. Classic has none. */
export default function HeroArt() {
  const { template } = useTheme();

  if (RIBBONS[template]) {
    return (
      <svg className="hero-art" data-art={template} viewBox="0 0 1440 800" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
        {RIBBONS[template].map((r, n) => (
          <g key={n} fill="none">
            {r.lines.map(({ d, t }) => (
              <path key={t} d={d} style={{ stroke: `color-mix(in oklab, ${r.a}, ${r.b} ${Math.round(t * 100)}%)` }} />
            ))}
          </g>
        ))}
      </svg>
    );
  }
  if (template === 'aurora') {
    return <div className="hero-art" data-art="aurora" aria-hidden="true"><i /><i /><i /><b /></div>;
  }
  if (template === 'golden') {
    return <div className="hero-art" data-art="golden" aria-hidden="true"><b /><i /><i /></div>;
  }
  return null;
}
