import React, { useState, useEffect, useMemo } from 'react';
import ProductCard, { ProductSpotlight } from './ProductCard';
import { fetchProductsFromSheet } from '../services/sheetService';
import { GOOGLE_SHEET_CONFIG } from '../mock/productsData';
import { readStored, writeStored } from '../utils/storage';
import '../features/product/product.css';

// Search & category filters only appear once the list is long enough to need them.
const FILTER_THRESHOLD = 4;

// Photos: Unsplash (free to use under the Unsplash License), stored in public/images/products.
const CONVERTER_IMAGES = ['converter-1.jpg', 'converter-2.jpg', 'converter-3.jpg']
  .map((f) => `${import.meta.env.BASE_URL}images/products/${f}`);

const SHOP_IMAGES = ['shop-inside.webp', 'shop-shelf.webp', 'shop-front.webp']
  .map((f) => `${import.meta.env.BASE_URL}images/smart-shop/${f}`);

export default function ProductSection({ onSelectStore, onOpenConverter, onOpenShop }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  // Google Sheet data source (owner setting, tucked away at the bottom)
  const [sheetId, setSheetId] = useState(() => readStored('j2n_sheet_id', '') || GOOGLE_SHEET_CONFIG.spreadsheetId);
  const [sheetEnabled, setSheetEnabled] = useState(() => {
    const saved = readStored('j2n_sheet_enabled', null);
    return typeof saved === 'boolean' ? saved : GOOGLE_SHEET_CONFIG.enabled;
  });
  const [showConfig, setShowConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      setLoading(true);
      try {
        const data = await fetchProductsFromSheet(sheetEnabled ? sheetId : '');
        if (!cancelled) setProducts(data);
      } catch (err) {
        console.error('Error loading products:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => { cancelled = true; };
  }, [sheetId, sheetEnabled]);

  // Unit Converter: a product of its own, shown with the same card design as the store.
  const converter = useMemo(() => (onOpenConverter ? {
    id: 'unit-converter',
    title: 'Unit Converter',
    subtitle: 'Land & floor area, length and plot area',
    description: 'Convert sq ft, sq m, cents, grounds, acres and 20+ more units, or work out a plot\'s area from its length and width.',
    images: CONVERTER_IMAGES,
    tags: ['React', '26 units', 'Indian land units', 'Shareable links'],
    features: ['Indian land units (cent, ground, guntha, ankanam)', 'Plot area from length × width', 'Shareable conversion links', 'Recent conversions saved'],
    action: { label: 'Open Converter', onClick: onOpenConverter }
  } : null), [onOpenConverter]);

  // KVP Smart Shop: the walk-in clothing store (features/ecommerce).
  const smartShop = useMemo(() => (onOpenShop ? {
    id: 'kvp-smart-shop',
    title: 'KVP Smart Shop',
    subtitle: 'A clothing store you can walk through',
    description: 'Walk past the rails, take a shirt, T-shirt or pair of shoes off the shelf, and pay at the counter. Your bill goes to WhatsApp as a picture.',
    images: SHOP_IMAGES,
    tags: ['React', 'Three.js', 'Google Sheets', 'WhatsApp'],
    features: ['3D store with men\'s and women\'s sections', 'Turn items around and change their colour', 'Full outfits added in one go', 'Products managed from a Google Sheet'],
    action: { label: 'Enter the Shop', onClick: onOpenShop }
  } : null), [onOpenShop]);

  const featured = products.find((p) => p.isFeatured) || products[0];
  const others = products.filter((p) => p !== featured);
  const totalCount = products.length + (converter ? 1 : 0) + (smartShop ? 1 : 0);
  const showFilters = products.length > FILTER_THRESHOLD;
  const categories = ['All', ...new Set(products.map((p) => p.category).filter(Boolean))];

  const filteredOthers = useMemo(() => {
    if (!showFilters) return others;
    const term = searchTerm.trim().toLowerCase();
    return [featured, ...others].filter((p) => {
      if (!p) return false;
      if (activeCategory !== 'All' && p.category?.toLowerCase() !== activeCategory.toLowerCase()) return false;
      if (!term) return true;
      return [p.title, p.subtitle, p.description, p.category, ...(p.tags || [])]
        .some((v) => v && v.toLowerCase().includes(term));
    });
  }, [showFilters, others, featured, searchTerm, activeCategory]);

  const handleToggleSheet = () => {
    const next = !sheetEnabled;
    setSheetEnabled(next);
    writeStored('j2n_sheet_enabled', next);
  };

  const handleSaveSheetId = (e) => {
    e.preventDefault();
    const inputId = e.target.elements.sheetIdInput.value.trim();
    setSheetId(inputId);
    writeStored('j2n_sheet_id', inputId);
    setConfigMsg('Saved on this device — loading products from your sheet…');
  };

  return (
    <section id="products-section" className="pd-page">
      <div className="container">
        {/* Header */}
        <div className="pd-header">
          <div className="pd-header-text">
            <span className="pd-eyebrow">
              <span className="pd-eyebrow-dot" aria-hidden="true" />
              Designed &amp; built by Pradeep
            </span>
            <h1 className="pd-title">My Products</h1>
            <p className="pd-subtitle">Real, working apps you can open and use today — from an online vegetable store to everyday utilities.</p>
          </div>
          {!loading && (
            <div className="pd-stat">
              <span className="pd-stat-value">{totalCount}</span>
              <span className="pd-stat-label">{totalCount === 1 ? 'Product' : 'Products'}</span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="pd-loading">
            <div className="spinner" style={{ borderTopColor: 'var(--color-primary)' }}></div>
            <p>Loading products…</p>
          </div>
        ) : (
          <>
            {/* Spotlight */}
            {featured && !showFilters && <ProductSpotlight product={featured} onSelect={onSelectStore} />}

            {smartShop && <ProductSpotlight product={smartShop} badge="New" />}

            {converter && <ProductSpotlight product={converter} badge={null} />}

            {/* Optional search + filters for long lists */}
            {showFilters && (
              <div className="pd-controls">
                <div className="pd-search">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                  <input
                    type="search"
                    placeholder="Search products by name, tag or feature…"
                    aria-label="Search products"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="pd-filters" role="group" aria-label="Filter by category">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`pd-filter ${activeCategory === cat ? 'active' : ''}`}
                      aria-pressed={activeCategory === cat}
                      onClick={() => setActiveCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Grid */}
            {filteredOthers.length > 0 && (
              <>
                <h2 className="pd-grid-title">{showFilters ? 'All products' : 'More products'}</h2>
                <div className="pd-grid">
                  {filteredOthers.map((p) => (
                    <ProductCard key={p.id} product={p} onSelect={onSelectStore} />
                  ))}
                </div>
              </>
            )}

            {showFilters && filteredOthers.length === 0 && (
              <div className="pd-empty">
                <h3>No products found</h3>
                <p>Nothing matches “{searchTerm}”. Try a different search or category.</p>
                <button type="button" className="btn btn-secondary btn-small" onClick={() => { setSearchTerm(''); setActiveCategory('All'); }}>
                  Reset filters
                </button>
              </div>
            )}
          </>
        )}

        {/* Owner setting: data source */}
        <div className="pd-source">
          <button type="button" className="pd-source-link" onClick={() => setShowConfig((v) => !v)} aria-expanded={showConfig}>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>
            Data source: {sheetEnabled && sheetId ? 'Google Sheet' : 'built-in list'} · {showConfig ? 'Hide settings' : 'Connect Google Sheet'}
          </button>

          {showConfig && (
            <div className="pd-source-panel">
              <div className="pd-source-head">
                <strong>Google Sheet data source</strong>
                <button type="button" className={`btn btn-small ${sheetEnabled ? 'btn-primary' : 'btn-secondary'}`} onClick={handleToggleSheet}>
                  {sheetEnabled ? 'Sync on' : 'Sync off'}
                </button>
              </div>
              <p>Manage products from your own Google Sheet. Share it as <strong>“Anyone with the link can view”</strong>, then paste its ID below.</p>
              <form onSubmit={handleSaveSheetId} className="pd-source-form">
                <input type="text" name="sheetIdInput" placeholder="Google Spreadsheet ID" defaultValue={sheetId} required aria-label="Google Spreadsheet ID" />
                <button type="submit" className="btn btn-secondary btn-small">Save &amp; load</button>
              </form>
              {configMsg && <p className="pd-source-msg" role="status">{configMsg}</p>}
              <p className="pd-source-hint">
                Columns: <code>id, title, subtitle, description, category, pricing, link, images, tags, features, isFeatured</code>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
