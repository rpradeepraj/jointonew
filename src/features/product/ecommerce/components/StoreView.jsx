import React, { useState, useEffect, useRef } from 'react';
import StoreHeader from './StoreHeader';
import StoreHero from './StoreHero';
import StoreErrorPanel from './StoreErrorPanel';
import StoreProductCard from './StoreProductCard';
import CartDrawer from './CartDrawer';
import StoreSearch from './StoreSearch';
import { productImage } from '../utils/productImages';
import { useCart } from '../hooks/useCart';
import { useTranslation } from '../hooks/useTranslation';
import { fetchStoreProductsFromSheet } from '../services/storeSheetService';
import { VEGETABLE_SHEET_CONFIG } from '../mock/storeData';
import { cartSubtotal } from '../utils/orderMessage';
import '../store.css';

export default function StoreView({ onBack }) {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  // Custom Hooks
  const { lang, toggleLanguage, t } = useTranslation();
  const {
    cartItems,
    cartOpen,
    setCartOpen,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    totalItemsCount
  } = useCart();

  // Start at the top of the store when it opens
  useEffect(() => {
    window.scrollTo(0, 0);
    return () => clearTimeout(toastTimer.current);
  }, []);

  // Add the original (English) product, then show a short confirmation
  // instead of popping the cart open on every add.
  const handleAdd = (product, size, price) => {
    addToCart(product, size, price);
    const label = lang === 'TA' ? product.nameTa || t(product.name) : product.name;
    setToast({ id: Date.now(), text: `${label} (${size}) ${t('added to cart')}` });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  const subtotal = cartSubtotal(cartItems);

  const displayName = (p) => (lang === 'TA' ? p.nameTa || t(p.name) : p.name);

  // Sticky toolbar: pinned right under the store header. The header's real
  // height is measured (it differs by screen size) and shared as a CSS variable.
  const wrapperRef = useRef(null);
  const toolbarRef = useRef(null);
  const [toolbarStuck, setToolbarStuck] = useState(false);

  useEffect(() => {
    const header = wrapperRef.current?.querySelector('.store-header');
    if (!header) return undefined;
    const setHeight = () => {
      wrapperRef.current?.style.setProperty('--store-header-h', `${Math.round(header.getBoundingClientRect().height)}px`);
    };
    setHeight();
    const ro = new ResizeObserver(setHeight);
    ro.observe(header);

    const checkStuck = () => {
      const bar = toolbarRef.current;
      if (!bar) return;
      const stickyTop = header.getBoundingClientRect().height + 12;
      setToolbarStuck(bar.getBoundingClientRect().top <= stickyTop + 1 && window.scrollY > 0);
    };
    checkStuck();
    window.addEventListener('scroll', checkStuck, { passive: true });
    window.addEventListener('resize', checkStuck);
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', checkStuck);
      window.removeEventListener('resize', checkStuck);
    };
  }, [loading]);

  // Picking a suggestion: filter by the English name (what the grid filter matches on) and jump to results.
  const handlePick = (p) => {
    setActiveCategory('All');
    setSearchTerm(p.name);
    requestAnimationFrame(() => {
      const grid = document.querySelector('.store-products-grid');
      if (grid) window.scrollTo({ top: grid.getBoundingClientRect().top + window.scrollY - 300, behavior: 'smooth' });
    });
  };

  const searchProps = { products, value: searchTerm, onChange: setSearchTerm, displayName, t, onPick: handlePick };

  const getQuantity = (productId, size) =>
    cartItems.find((item) => item.id === productId && item.size === size)?.quantity ?? 0;

  // Load store inventory products dynamically from config sheet
  useEffect(() => {
    async function loadStoreData() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchStoreProductsFromSheet(VEGETABLE_SHEET_CONFIG.spreadsheetId);
        setProducts(data.map((p) => ({ ...p, image: productImage(p.id, p.image) })));
      } catch (err) {
        console.error("Error loading store products:", err);
        setError(err.message || "Failed to load products from Google Sheet.");
      } finally {
        setLoading(false);
      }
    }
    loadStoreData();
  }, []);

  // Search & filter products
  useEffect(() => {
    let result = products;

    if (activeCategory !== 'All') {
      result = result.filter(
        (p) => p.category && p.category.toLowerCase() === activeCategory.toLowerCase()
      );
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (p) =>
          (p.name && p.name.toLowerCase().includes(term)) ||
          (p.description && p.description.toLowerCase().includes(term)) ||
          (p.category && p.category.toLowerCase().includes(term)) ||
          (p.ingredients && p.ingredients.some(ing => ing.toLowerCase().includes(term)))
      );
    }

    setFilteredProducts(result);
  }, [searchTerm, activeCategory, products]);

  // Extract categories dynamically
  const categories = ['All', ...new Set(products.map((p) => p.category).filter(Boolean))];

  return (
    <div className="store-container-wrapper" ref={wrapperRef}>
      
      {/* Header component */}
      <StoreHeader 
        lang={lang} 
        onToggleLanguage={toggleLanguage} 
        onOpenCart={() => setCartOpen(true)} 
        cartCount={totalItemsCount}
        cartTotal={subtotal}

        onBack={onBack} 
        t={t} 
      />

      {/* Hero Section Component */}
      <StoreHero t={t} />

      {/* Main Shop Products Catalog */}
      <main id="store-products" className="container store-main" style={{ marginTop: '2rem' }}>
        
        {/* Search & Categories toolbar: sticks right under the header while browsing */}
        <div className={`store-toolbar ${toolbarStuck ? 'is-stuck' : ''}`} ref={toolbarRef}>
          <div className="store-toolbar-head">
            <h2 className="store-toolbar-title">{t("Shop fresh cuts")}</h2>
            {!loading && !error && (
              <span className="store-toolbar-count" aria-live="polite">
                {filteredProducts.length} {t("items")}
              </span>
            )}
          </div>

          <StoreSearch {...searchProps} />

          {!loading && !error && categories.length > 1 && (
            <div className="store-filters-list" role="group" aria-label="Categories">
              {categories.map((cat) => {
                const count = cat === 'All'
                  ? products.length
                  : products.filter((p) => p.category && p.category.toLowerCase() === cat.toLowerCase()).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`store-filter-pill ${activeCategory === cat ? 'active' : ''}`}
                    aria-pressed={activeCategory === cat}
                    onClick={() => setActiveCategory(cat)}
                  >
                    {t(cat)}
                    <span className="store-filter-count">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Dynamic products list or loading/error layouts */}
        {error ? (
          <StoreErrorPanel error={error} sheetId={VEGETABLE_SHEET_CONFIG.spreadsheetId} t={t} />
        ) : loading ? (
          <div className="product-loading-container">
            <div className="spinner" style={{ borderTopColor: 'var(--store-primary)' }}></div>
            <p style={{ color: 'var(--store-text-muted)' }}>
              {t("Loading fresh cuts inventory...")}
            </p>
          </div>
        ) : (
          <>
            {filteredProducts.length > 0 ? (
              <div className="store-products-grid">
                {filteredProducts.map((prod) => (
                  <StoreProductCard 
                    key={prod.id} 
                    t={t}
                    product={{
                      ...prod,
                      name: lang === 'TA' ? prod.nameTa || t(prod.name) : prod.name,
                      description: lang === 'TA' && prod.descriptionTa ? prod.descriptionTa : prod.description,
                      ingredients: (prod.ingredients || []).map(ing => t(ing))
                    }} 
                    getQuantity={(size) => getQuantity(prod.id, size)}
                    onAddToCart={(size, price) => handleAdd(prod, size, price)}
                    onUpdateQuantity={(size, qty) => updateQuantity(prod.id, size, qty)}
                  />
                ))}
              </div>
            ) : (
              <div className="no-products-found" style={{ background: '#fff', border: '1px solid var(--store-border)' }}>
                <h3>{t("No Vegetables Found")}</h3>
                <p>{t("No products matched your search. Try resetting your filters.")}</p>
              </div>
            )}
          </>
        )}
      </main>

      {/* Added-to-cart confirmation */}
      <div className="store-toast-region" aria-live="polite">
        {toast && (
          <div key={toast.id} className="store-toast">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
            {toast.text}
          </div>
        )}
      </div>

      {/* Floating cart button */}
      {totalItemsCount > 0 && !cartOpen && (
        <button
          type="button"
          className="store-fab"
          onClick={() => setCartOpen(true)}
          aria-label={`${t('View Cart')}: ${totalItemsCount} ${t('items')}, ₹${subtotal}`}
        >
          <span className="store-fab-total" aria-hidden="true">₹{subtotal}</span>
          <span className="store-fab-icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
            <span key={totalItemsCount} className="store-fab-badge">{totalItemsCount}</span>
          </span>
        </button>
      )}

      <CartDrawer 
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cartItems}
        lang={lang}
        t={t}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onClearCart={clearCart}
      />
    </div>
  );
}
