import React, { Suspense, lazy, useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import Developer from './developer/Developer';
import ProductSection from './components/ProductSection';
import StoreView from './features/product/ecommerce/components/StoreView';
import ConverterView from './features/tools/unit-converter/components/ConverterView';

// KVP Smart Shop (with its 3D store) downloads only when someone opens it.
const ShopView = lazy(() => import('./features/ecommerce/components/ShopView'));


// Global Scroll Reveal CSS
import './features/scroll-reveal/scroll-reveal.css';

function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  // Only these tabs exist; old links (e.g. ?tab=github, ?tab=learning) fall back to Home.
  // The Unit Converter is a product now: old ?tab=tools links open it under Product.
  const requested = params.get('tab');
  if (requested === 'tools') return { tab: 'product', store: false, converter: true, shop: false };
  const tab = ['home', 'product'].includes(requested) ? requested : 'home';
  const view = tab === 'product' ? params.get('view') : null;
  return { tab, store: view === 'store', converter: view === 'converter', shop: view === 'smartshop' };
}

export default function App() {
  const [activeTab, setActiveTab] = useState(() => readUrlState().tab);
  const [viewStore, setViewStore] = useState(() => readUrlState().store);
  const [viewConverter, setViewConverter] = useState(() => readUrlState().converter);
  const [viewShop, setViewShop] = useState(() => readUrlState().shop);
  const [profile, setProfile] = useState(null);

  // Fetch live profile details on mount
  useEffect(() => {
    async function fetchLiveProfile() {
      try {
        const res = await fetch("https://api.github.com/users/rpradeepraj");
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
        }
      } catch (err) {
        console.warn("Failed to fetch live profile in App.jsx", err);
      }
    }
    fetchLiveProfile();
  }, []);

  useEffect(() => {
    if (activeTab !== 'product') {
      setViewStore(false);
      setViewConverter(false);
      setViewShop(false);
    }
  }, [activeTab]);

  useEffect(() => {
    // Initialize Lucide Icons on mount and tab switch
    if (window.lucide) {
      window.lucide.createIcons();
    }

    // Mirror ?tab= and ?view=store into the URL so refresh / back work.
    // Only push when the URL actually changes, so back/forward don't loop.
    const params = new URLSearchParams(window.location.search);
    if (activeTab === 'home') {
      params.delete('tab');
    } else {
      params.set('tab', activeTab);
    }
    if (viewStore && activeTab === 'product') {
      params.set('view', 'store');
    } else if (viewConverter && activeTab === 'product') {
      params.set('view', 'converter');
    } else if (viewShop && activeTab === 'product') {
      params.set('view', 'smartshop');
    } else {
      params.delete('view');
      params.delete('item');
    }
    const newSearch = params.toString();
    const newUrl = window.location.pathname + (newSearch ? '?' + newSearch : '') + window.location.hash;
    const currentUrl = window.location.pathname + window.location.search + window.location.hash;
    if (newUrl !== currentUrl) {
      window.history.pushState(null, '', newUrl);
    }
  }, [activeTab, viewStore, viewConverter, viewShop]);

  useEffect(() => {
    // Listen for back/forward navigation
    const handlePopState = () => {
      const { tab, store, converter, shop } = readUrlState();
      setActiveTab(tab);
      setViewStore(store);
      setViewConverter(converter);
      setViewShop(shop);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  return (
    <>
      {!viewStore && !viewShop && <Header activeTab={activeTab} setActiveTab={setActiveTab} profile={profile} />}
      <main>
        {activeTab === 'home' ? (
          <Developer profile={profile} onSelectStore={() => {
            setActiveTab('product');
            setViewStore(true);
          }} />
        ) : activeTab === 'product' ? (
          viewStore ? (
            <StoreView onBack={() => setViewStore(false)} />
          ) : viewShop ? (
            <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
              <ShopView onBack={() => { setViewShop(false); window.scrollTo({ top: 0 }); }} />
            </Suspense>
          ) : viewConverter ? (
            <ConverterView onBack={() => { setViewConverter(false); window.scrollTo({ top: 0 }); }} />
          ) : (
            <ProductSection
              onSelectStore={() => setViewStore(true)}
              onOpenShop={() => setViewShop(true)}
              onOpenConverter={() => { setViewConverter(true); window.scrollTo({ top: 0 }); }}
            />
          )
        ) : null}
      </main>
      {!viewStore && !viewShop && <Footer profile={profile} />}
    </>
  );
}
