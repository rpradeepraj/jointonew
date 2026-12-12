import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from '../utils/storage';
import { CLASSIC_TEMPLATE, DEFAULT_TEMPLATE, SHOW_THEME_PICKER, isTemplate } from '../features/themes/templates';

const MODE_KEY = 'j2n_theme';
const TEMPLATE_KEY = 'j2n_template';

const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)');
const listeners = new Set();

const savedMode = () => {
  const m = readStored(MODE_KEY, null);
  return m === 'light' || m === 'dark' ? m : null;
};
const savedTemplate = () => {
  if (!SHOW_THEME_PICKER) {
    // No icon means no way to switch back, so don't leave anyone on an old choice.
    writeStored(TEMPLATE_KEY, DEFAULT_TEMPLATE);
    return DEFAULT_TEMPLATE;
  }
  const t = readStored(TEMPLATE_KEY, null);
  return isTemplate(t) ? t : DEFAULT_TEMPLATE;
};

let state = {
  theme: savedMode() ?? (systemDark?.matches ? 'dark' : 'light'),
  template: savedTemplate()
};

// Match the browser's address-bar colour to the page background.
function syncBrowserColour() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg-primary').trim();
  if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}

function update(patch) {
  state = { ...state, ...patch };
  syncBrowserColour();
  listeners.forEach((notify) => notify());
}

// Follow the OS light/dark setting until the visitor picks one.
systemDark?.addEventListener('change', (e) => {
  if (!savedMode()) update({ theme: e.matches ? 'dark' : 'light' });
});

function setMode(theme) {
  document.documentElement.dataset.theme = theme;
  writeStored(MODE_KEY, theme);
  update({ theme });
}

function applyTemplate(template) {
  if (template === CLASSIC_TEMPLATE) delete document.documentElement.dataset.template;
  else document.documentElement.dataset.template = template;
}
applyTemplate(state.template);

function setTemplate(template) {
  if (!isTemplate(template)) return;
  applyTemplate(template);
  writeStored(TEMPLATE_KEY, template);
  update({ template });
}

const toggleTheme = () => setMode(state.theme === 'dark' ? 'light' : 'dark');

const subscribe = (notify) => {
  listeners.add(notify);
  syncBrowserColour();
  return () => listeners.delete(notify);
};

/**
 * Site appearance, shared by every component that calls this.
 *   template  which theme template is on
 *   theme     'light' | 'dark'; only the Classic template has both
 * index.html applies the saved choice before first paint, so nothing flashes.
 */
export function useTheme() {
  const { theme, template } = useSyncExternalStore(subscribe, () => state);
  return { theme, template, setMode, setTemplate, toggleTheme, isClassic: template === CLASSIC_TEMPLATE };
}
