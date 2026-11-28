import React, { useEffect, useMemo, useRef, useState } from 'react';
import '../../../product/product.css'; // card + back-link styles shared with the Product page
import { MODES, POPULAR_PAIRS, findUnit } from '../data/units';
import { convert, formatNumber, parseInput, plainNumber } from '../utils/convert';
import { readStored, writeStored } from '../../../../utils/storage';
import UnitSelect from './UnitSelect';
import PlotCalculator from './PlotCalculator';
import '../converter.css';

const RECENT_KEY = 'j2n_uc_recent';
const URL_KEYS = ['mode', 'from', 'to', 'v'];
const TABS = [
  { id: 'area', label: 'Area', icon: 'M3 3h18v18H3z' },
  { id: 'length', label: 'Length', icon: 'M2 12h20M2 8v8M22 8v8M7 10v4M12 9v6M17 10v4' },
  { id: 'plot', label: 'Plot Area', icon: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10' }
];

function readInitialState() {
  const p = new URLSearchParams(window.location.search);
  const mode = ['area', 'length', 'plot'].includes(p.get('mode')) ? p.get('mode') : 'area';
  const unitMode = mode === 'plot' ? 'area' : mode;
  const d = MODES[unitMode].defaults;
  return {
    mode,
    from: findUnit(unitMode, p.get('from')) ? p.get('from') : d.from,
    to: findUnit(unitMode, p.get('to')) ? p.get('to') : d.to,
    input: p.get('v') && !Number.isNaN(parseInput(p.get('v'))) ? p.get('v') : '1'
  };
}

const LAND_UNITS = ['cent', 'ground', 'guntha', 'ankanam', 'acre', 'hectare'];
const POPULAR_GROUPS = [
  { id: 'land', title: 'Indian land', tone: 'warning', match: ([m, f, t]) => m === 'area' && (LAND_UNITS.includes(f) || LAND_UNITS.includes(t)) },
  { id: 'floor', title: 'Floor area', tone: 'primary', match: ([m, f, t]) => m === 'area' && !LAND_UNITS.includes(f) && !LAND_UNITS.includes(t) },
  { id: 'length', title: 'Length', tone: 'secondary', match: ([m]) => m === 'length' }
];

export default function ConverterView({ onBack }) {
  const initial = useMemo(readInitialState, []);
  const [mode, setMode] = useState(initial.mode);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [input, setInput] = useState(initial.input);
  const [swapTurns, setSwapTurns] = useState(0);
  const [copied, setCopied] = useState(false);
  const [recent, setRecent] = useState(() => {
    const saved = readStored(RECENT_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });
  const inputRef = useRef(null);
  const [popGroup, setPopGroup] = useState('land');

  const unitMode = mode === 'plot' ? 'area' : mode;
  const units = MODES[unitMode].units;
  const fromUnit = findUnit(unitMode, from);
  const toUnit = findUnit(unitMode, to);
  const value = parseInput(input);
  const result = convert(value, fromUnit, toUnit);
  const rate = convert(1, fromUnit, toUnit);

  // Keep the URL shareable (replace, not push, so typing doesn't flood history).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('mode', mode);
    if (mode === 'plot') {
      ['from', 'to', 'v'].forEach((k) => params.delete(k));
    } else {
      params.set('from', from);
      params.set('to', to);
      if (Number.isFinite(value)) params.set('v', plainNumber(value)); else params.delete('v');
    }
    window.history.replaceState(null, '', `${window.location.pathname}?${params}${window.location.hash}`);
  }, [mode, from, to, value]);

  // Remove our params when leaving the Tools tab.
  useEffect(() => () => {
    const params = new URLSearchParams(window.location.search);
    URL_KEYS.forEach((k) => params.delete(k));
    const qs = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
  }, []);

  // Save a conversion to "recent" once the user pauses typing.
  useEffect(() => {
    if (mode === 'plot' || !Number.isFinite(value) || value === 0) return undefined;
    const timer = setTimeout(() => {
      setRecent((prev) => {
        const entry = { mode, from, to, v: plainNumber(value) };
        const key = (e) => `${e.mode}|${e.from}|${e.to}|${e.v}`;
        const next = [entry, ...prev.filter((e) => key(e) !== key(entry))].slice(0, 6);
        writeStored(RECENT_KEY, next);
        return next;
      });
    }, 1500);
    return () => clearTimeout(timer);
  }, [mode, from, to, value]);

  const switchMode = (next) => {
    if (next === mode) return;
    const nextUnitMode = next === 'plot' ? 'area' : next;
    if (nextUnitMode !== unitMode) {
      setFrom(MODES[nextUnitMode].defaults.from);
      setTo(MODES[nextUnitMode].defaults.to);
    }
    setMode(next);
  };

  const applyPair = (pairMode, pairFrom, pairTo, v) => {
    setMode(pairMode);
    setFrom(pairFrom);
    setTo(pairTo);
    if (v !== undefined) setInput(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    inputRef.current?.focus({ preventScroll: true });
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
    if (Number.isFinite(result)) setInput(plainNumber(result));
    setSwapTurns((n) => n + 1);
  };

  const copyResult = async () => {
    if (!Number.isFinite(result)) return;
    try {
      await navigator.clipboard.writeText(plainNumber(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked — the value is still selectable on screen.
    }
  };

  const clearRecent = () => {
    setRecent([]);
    writeStored(RECENT_KEY, []);
  };

  const quickValues = ['1', '5', '10', '50', '100'];

  return (
    <section className="uc-page">
      <div className="container">
        {onBack && (
          <button type="button" className="product-back" onClick={onBack}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
            All products
          </button>
        )}
        <div className="uc-hero">
          <span className="uc-hero-icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/></svg>
          </span>
          <div>
            <h1 className="uc-title">Unit Converter</h1>
            <p className="uc-subtitle">Land and floor area — sq ft, sq m, cents, grounds, acres — plus length and plot area.</p>
          </div>
        </div>

        <div className="uc-main">
          <div>
            <div className="uc-card">
              <div className="uc-card-head">
                <div className="uc-segment" role="tablist" aria-label="Converter type">
                  {TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={mode === tab.id}
                      className={mode === tab.id ? 'active' : ''}
                      onClick={() => switchMode(tab.id)}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={tab.icon} /></svg>
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="uc-card-body">
                {mode === 'plot' ? (
                  <PlotCalculator />
                ) : (
                  <>
                    <div className="uc-converter">
                      <div className="uc-panel">
                        <label className="uc-panel-label" htmlFor="uc-input">From</label>
                        <input
                          ref={inputRef}
                          id="uc-input"
                          className="uc-big-input"
                          inputMode="decimal"
                          autoComplete="off"
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                          placeholder="0"
                        />
                        <UnitSelect id="uc-from" label="From unit" units={units} value={from} onChange={setFrom} />
                      </div>

                      <button
                        type="button"
                        className="uc-swap"
                        onClick={swap}
                        aria-label="Swap units"
                        style={{ '--turns': swapTurns }}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>
                      </button>

                      <div className="uc-panel uc-panel--result">
                        <span className="uc-panel-label">Result</span>
                        <output className="uc-big-result" htmlFor="uc-input uc-from uc-to" aria-live="polite">
                          {formatNumber(result)}
                        </output>
                        <UnitSelect id="uc-to" label="To unit" units={units} value={to} onChange={setTo} />
                        <button type="button" className={`uc-copy ${copied ? 'copied' : ''}`} onClick={copyResult} disabled={!Number.isFinite(result)}>
                          {copied ? (
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                          )}
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>

                    <div className="uc-toolbar">
                      <div className="uc-quick" role="group" aria-label="Quick values">
                        <span className="uc-quick-label">Quick values</span>
                        {quickValues.map((v) => (
                          <button
                            key={v}
                            type="button"
                            className={`uc-quick-btn ${input === v ? 'active' : ''}`}
                            onClick={() => setInput(v)}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                      <div className="uc-rates">
                        <span className="uc-rate">1 {fromUnit.short} = <strong>{formatNumber(rate)} {toUnit.short}</strong></span>
                        <span className="uc-rate">1 {toUnit.short} = <strong>{formatNumber(convert(1, toUnit, fromUnit))} {fromUnit.short}</strong></span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

          </div>
        </div>

        <div className="uc-lower">
          <div className="uc-panel-card">
            <div className="uc-panel-card-head">
              <h2 className="uc-block-title">Popular conversions</h2>
              <div className="uc-pills" role="tablist" aria-label="Conversion group">
                {POPULAR_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={popGroup === g.id}
                    className={`uc-pill tone-${g.tone} ${popGroup === g.id ? 'active' : ''}`}
                    onClick={() => setPopGroup(g.id)}
                  >
                    {g.title}
                  </button>
                ))}
              </div>
            </div>
            <ul className="uc-rows">
              {POPULAR_PAIRS
                .filter(POPULAR_GROUPS.find((g) => g.id === popGroup).match)
                // Show the readable direction only (1 bigger unit → n smaller units).
                .filter(([m, f, t]) => convert(1, findUnit(m, f), findUnit(m, t)) >= 1)
                .map(([m, f, t]) => {
                const fu = findUnit(m, f);
                const tu = findUnit(m, t);
                const active = mode === m && from === f && to === t;
                return (
                  <li key={`${m}-${f}-${t}`}>
                    <button type="button" className={active ? 'active' : ''} onClick={() => applyPair(m, f, t, '1')}>
                      <span className="uc-row-from">1 {fu.name}</span>
                      <span className="uc-row-arrow" aria-hidden="true">→</span>
                      <strong className="uc-row-to">{formatNumber(convert(1, fu, tu))} {tu.short}</strong>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="uc-panel-card">
            <div className="uc-panel-card-head">
              <h2 className="uc-block-title">Recent</h2>
              {recent.length > 0 && (
                <button type="button" className="uc-text-btn" onClick={clearRecent}>Clear</button>
              )}
            </div>
            {recent.length > 0 ? (
              <ul className="uc-rows">
                {recent.map((r) => {
                  const fu = findUnit(r.mode, r.from);
                  const tu = findUnit(r.mode, r.to);
                  return (
                    <li key={`${r.mode}-${r.from}-${r.to}-${r.v}`}>
                      <button type="button" onClick={() => applyPair(r.mode, r.from, r.to, r.v)}>
                        <span className="uc-row-from">{formatNumber(Number(r.v))} {fu.short}</span>
                        <span className="uc-row-arrow" aria-hidden="true">→</span>
                        <strong className="uc-row-to">{formatNumber(convert(Number(r.v), fu, tu))} {tu.short}</strong>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="uc-empty">Your recent conversions will appear here.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
