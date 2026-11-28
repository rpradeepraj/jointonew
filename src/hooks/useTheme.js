import { useEffect, useState } from 'react';
import { readStored, writeStored } from '../utils/storage';

const THEME_KEY = 'j2n_theme';
const media = () => window.matchMedia?.('(prefers-color-scheme: dark)');

function resolveInitial() {
  const saved = readStored(THEME_KEY, null);
  if (saved === 'light' || saved === 'dark') return saved;
  return media()?.matches ? 'dark' : 'light';
}

/**
 * Light / dark theme. Follows the OS setting until the visitor picks one with
 * the toggle; that choice is then remembered. index.html applies the saved
 * choice before first paint so there is no flash of the wrong theme.
 */
export function useTheme() {
  const [theme, setTheme] = useState(resolveInitial);

  useEffect(() => {
    const saved = readStored(THEME_KEY, null);
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1220' : '#f8fafc');
  }, [theme]);

  // Track OS changes while the visitor hasn't chosen explicitly.
  useEffect(() => {
    const mq = media();
    if (!mq) return undefined;
    const onChange = (e) => {
      const saved = readStored(THEME_KEY, null);
      if (saved !== 'light' && saved !== 'dark') setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    writeStored(THEME_KEY, next);
    setTheme(next);
  };

  return { theme, toggleTheme };
}
