import React, { useState, useEffect } from 'react';
import { portfolioData } from '../mock/portfolioData';
import '../features/navigation/navigation.css';
import { useTheme } from '../hooks/useTheme';
import ThemePicker from '../features/themes/ThemePicker';
import { SHOW_THEME_PICKER } from '../features/themes/templates';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: 'house' },
  { id: 'product', label: 'Product', icon: 'package' },
];

export default function Header({ activeTab, setActiveTab, profile }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuActive, setMenuActive] = useState(false);
  const { theme, toggleTheme, isClassic } = useTheme();
  
  // Resolve resume download link dynamically based on environment
  const isProd = import.meta.env.PROD;
  const resumeUrl = isProd 
    ? `/jointonew/${portfolioData.personalInfo.resumeUrl}` 
    : `/${portfolioData.personalInfo.resumeUrl}`;
  
  // Use live profile name if available, otherwise static name
  const name = profile && profile.name ? profile.name : portfolioData.personalInfo.name;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, [menuActive]);

  // Open drawer: lock page scroll and close on Esc.
  useEffect(() => {
    if (!menuActive) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMenuActive(false); };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [menuActive]);

  const toggleMenu = () => {
    setMenuActive(!menuActive);
  };

  const closeMenu = () => {
    setMenuActive(false);
  };

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    closeMenu();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Extract firstName and lastName from full name
  const nameParts = name.split(' ');
  const firstName = nameParts[0] || 'PRADEEP';
  const lastName = nameParts.slice(1).join(' ') || 'RAJ';

  return (
    <>
      <header id="header" className={scrolled ? 'scrolled' : ''}>
        <div className="container header-container">
          <a href="#" className="logo" onClick={(e) => { e.preventDefault(); handleTabClick('home'); }}>
            <span className="logo-glow">{firstName}</span> {lastName}
          </a>
          <nav id="nav-menu">
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href="#"
                    className={`nav-link ${activeTab === item.id ? 'active-tab' : ''}`}
                    aria-current={activeTab === item.id ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleTabClick(item.id); }}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="header-actions">
            {activeTab === 'home' && (
              <a href={resumeUrl} download={resumeUrl} className="btn btn-secondary btn-small">
                <i data-lucide="download"></i> Resume
              </a>
            )}
            {SHOW_THEME_PICKER && <ThemePicker />}
            {/* Light/dark only exists in the Classic theme; the others have one fixed look. */}
            {isClassic && (
              <button
                type="button"
                className="theme-toggle"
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
            <button
              id="mobile-nav-toggle"
              type="button"
              aria-label={menuActive ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuActive}
              aria-controls="mobile-menu"
              onClick={toggleMenu}
            >
              <i data-lucide={menuActive ? 'x' : 'menu'}></i>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile side navigation: dimmed backdrop + drawer. Tap outside or press Esc to close. */}
      <div
        className={`mobile-backdrop ${menuActive ? 'active' : ''}`}
        onClick={closeMenu}
        aria-hidden="true"
      />
      <aside
        id="mobile-menu"
        className={`mobile-menu ${menuActive ? 'active' : ''}`}
        aria-label="Site navigation"
        aria-hidden={!menuActive}
      >
        <p className="mobile-menu-label">Menu</p>
        <ul className="mobile-nav-list">
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <a
                href="#"
                className={`mobile-link ${activeTab === item.id ? 'active-tab' : ''}`}
                aria-current={activeTab === item.id ? 'page' : undefined}
                tabIndex={menuActive ? 0 : -1}
                onClick={(e) => { e.preventDefault(); handleTabClick(item.id); }}
              >
                <span className="mobile-link-icon"><i data-lucide={item.icon}></i></span>
                <span className="mobile-link-text">{item.label}</span>
                <i data-lucide="chevron-right" className="mobile-link-arrow"></i>
              </a>
            </li>
          ))}
        </ul>
        {activeTab === 'home' && (
          <div className="mobile-menu-footer">
            <a
              href={resumeUrl}
              download={resumeUrl}
              className="btn btn-primary btn-full"
              tabIndex={menuActive ? 0 : -1}
              onClick={closeMenu}
            >
              <i data-lucide="download"></i> Download Resume
            </a>
          </div>
        )}
      </aside>
    </>
  );
}
