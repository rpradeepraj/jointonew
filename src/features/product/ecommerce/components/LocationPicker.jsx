import React, { useEffect, useRef, useState } from 'react';

// Leaflet (~40 KB gz) is only loaded once the customer asks for their location.
let leafletPromise = null;
function loadLeaflet() {
  if (!leafletPromise) {
    leafletPromise = Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(
      ([mod]) => mod.default || mod
    );
  }
  return leafletPromise;
}

const round = (n) => Math.round(n * 1e6) / 1e6;

// Best-effort reverse geocode (OpenStreetMap Nominatim) to suggest area & pincode.
async function reverseGeocode(lat, lng, lang) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=${lang === 'TA' ? 'ta,en' : 'en'}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const a = data.address || {};
    const area = a.suburb || a.neighbourhood || a.city_district || a.village || a.town || '';
    return { area, postcode: a.postcode || '', label: data.display_name || '' };
  } catch {
    return null;
  }
}

const GEO_ERRORS = {
  1: 'Location permission was denied. Please allow location access in your browser settings, or type your address.',
  2: 'Could not detect your location. Please check GPS / network and try again.',
  3: 'Getting your location took too long. Please try again.'
};

/**
 * Lets the customer share a delivery pin.
 *   value     { lat, lng, accuracy? } | null
 *   onChange  called with the new value (or null when removed)
 *   onPlace   optional; called with { area, label } from reverse geocoding
 */
export default function LocationPicker({ value, onChange, onPlace, lang, t }) {
  const [status, setStatus] = useState('idle'); // idle | locating | error
  const [error, setError] = useState('');
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const onPlaceRef = useRef(onPlace);
  onChangeRef.current = onChange;
  onPlaceRef.current = onPlace;

  const updatePin = (lat, lng, accuracy) => {
    const next = { lat: round(lat), lng: round(lng), ...(accuracy ? { accuracy: Math.round(accuracy) } : {}) };
    onChangeRef.current(next);
    reverseGeocode(next.lat, next.lng, lang).then((place) => {
      if (place && onPlaceRef.current) onPlaceRef.current(place);
    });
  };

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setStatus('error');
      setError(t('Your browser does not support location. Please type your address.'));
      return;
    }
    setStatus('locating');
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus('idle');
        updatePin(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      (err) => {
        setStatus('error');
        setError(t(GEO_ERRORS[err.code] || GEO_ERRORS[2]));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  // Create the map when a pin first exists; keep the marker in sync afterwards.
  useEffect(() => {
    if (!value || !mapEl.current) return;
    let cancelled = false;

    loadLeaflet().then((L) => {
      if (cancelled || !mapEl.current) return;
      const latLng = [value.lat, value.lng];

      if (!mapRef.current) {
        const map = L.map(mapEl.current, { zoomControl: true, attributionControl: true }).setView(latLng, 17);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap'
        }).addTo(map);

        const icon = L.divIcon({ className: 'loc-pin', html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28] });
        const marker = L.marker(latLng, { draggable: true, icon, keyboard: true, title: 'Delivery location' }).addTo(map);
        marker.on('dragend', () => {
          const p = marker.getLatLng();
          updatePin(p.lat, p.lng);
        });
        map.on('click', (e) => {
          marker.setLatLng(e.latlng);
          updatePin(e.latlng.lat, e.latlng.lng);
        });

        mapRef.current = map;
        markerRef.current = marker;
        // The drawer may still be animating; recompute size once laid out.
        setTimeout(() => map.invalidateSize(), 50);
      } else {
        const current = markerRef.current.getLatLng();
        if (current.lat !== value.lat || current.lng !== value.lng) {
          markerRef.current.setLatLng(latLng);
          mapRef.current.setView(latLng);
        }
      }
    });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.lat, value?.lng]);

  // Tear the map down when the pin is removed or the component unmounts.
  useEffect(() => {
    if (value) return undefined;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      markerRef.current = null;
    }
    return undefined;
  }, [value]);

  useEffect(() => () => mapRef.current?.remove(), []);

  return (
    <div className="loc-picker">
      {!value ? (
        <button type="button" className="loc-btn" onClick={locate} disabled={status === 'locating'}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
          {status === 'locating' ? t('Detecting location…') : t('Use my current location')}
        </button>
      ) : (
        <>
          <div ref={mapEl} className="loc-map" aria-label={t('Delivery location map')} />
          <div className="loc-meta">
            <span>
              {t('Drag the pin or tap the map to adjust.')}
              {value.accuracy ? ` ±${value.accuracy} m` : ''}
            </span>
            <span className="loc-actions">
              <button type="button" className="loc-link" onClick={locate}>{t('Re-detect')}</button>
              <button type="button" className="loc-link danger" onClick={() => onChange(null)}>{t('Remove')}</button>
            </span>
          </div>
        </>
      )}
      {status === 'error' && <p className="checkout-error" role="alert">{error}</p>}
    </div>
  );
}

