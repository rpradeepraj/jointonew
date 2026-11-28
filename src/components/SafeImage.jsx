import React, { useEffect, useState } from 'react';

/**
 * <img> that never shows a broken image. If `src` fails to load it tries each
 * entry in `fallbacks` in order; if all fail it renders a neutral placeholder.
 */
export default function SafeImage({ src, fallbacks = [], alt = '', className = '', placeholderClassName = '', ...rest }) {
  const sources = [src, ...fallbacks].filter(Boolean);
  const [index, setIndex] = useState(0);

  // Start again from the first source whenever the requested image changes.
  useEffect(() => {
    setIndex(0);
  }, [src]);

  if (index >= sources.length) {
    return (
      <div className={`safe-image-placeholder ${placeholderClassName || className}`} role="img" aria-label={alt}>
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
      </div>
    );
  }

  return (
    <img
      {...rest}
      src={sources[index]}
      alt={alt}
      className={className}
      onError={() => setIndex((i) => i + 1)}
    />
  );
}

/** Local photo kept for each store product, plus a general fallback. */
export function storeImageFallbacks(productId) {
  const base = `${import.meta.env.BASE_URL}images/store/`;
  return [productId && `${base}${productId}.jpg`, `${base}fallback.jpg`].filter(Boolean);
}
