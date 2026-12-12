import React from 'react';
import { useTheme } from '../../../../hooks/useTheme';
import ThemePicker from '../../../themes/ThemePicker';
import { SHOW_THEME_PICKER } from '../../../themes/templates';

export default function StoreHeader({ lang, onToggleLanguage, onOpenCart, cartCount, cartTotal = 0, onBack, t }) {
  const { theme, toggleTheme, isClassic } = useTheme();

  return (
    <header className="store-header">
      <div className="container store-header-container">
        {/* Logo and Branding title */}
        <div className="store-logo-area">
          <span className="store-logo-mark" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 11-1 9"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/><path d="M4.5 15.5h15"/><path d="m5 11 4-7"/><path d="m9 11 1 9"/></svg>
          </span>
          <div className="store-logo-text">
            <h1>{t("Vegetables")}</h1>
            <p className="store-logo-sub">{t("ONLINE MART")}</p>
          </div>
        </div>

        {/* Action controls */}
        <div className="store-header-actions">
          {/* Language: segmented EN | தமிழ் */}
          <div className="store-lang" role="group" aria-label="Language">
            <button
              type="button"
              className={lang === 'EN' ? 'active' : ''}
              aria-pressed={lang === 'EN'}
              onClick={() => lang !== 'EN' && onToggleLanguage()}
            >
              EN
            </button>
            <button
              type="button"
              className={lang === 'TA' ? 'active' : ''}
              aria-pressed={lang === 'TA'}
              onClick={() => lang !== 'TA' && onToggleLanguage()}
              lang="ta"
            >
              தமிழ்
            </button>
          </div>

          {/* Light / dark theme */}
          {SHOW_THEME_PICKER && <ThemePicker className="store-icon-btn" />}
          {isClassic && (
            <button
              type="button"
              className="store-icon-btn store-mode-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            >
              {theme === 'dark' ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
              )}
            </button>
          )}

          {/* Cart */}
          <button
            type="button"
            className="store-cart-btn"
            onClick={onOpenCart}
            aria-label={`Open cart, ${cartCount} items`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
            <span className="store-cart-label">{t("Cart")}</span>
            <span className="store-cart-count">{cartCount}</span>
            {cartCount > 0 && <span className="store-cart-total">₹{cartTotal}</span>}
          </button>

          {/* Back to portfolio */}
          <button type="button" className="back-portfolio-btn" onClick={onBack} aria-label={t("Back to Portfolio")}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
            <span className="back-portfolio-text">{t("Portfolio")}</span>
          </button>
        </div>
      </div>

    </header>
  );
}
