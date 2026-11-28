import React, { useState } from 'react';

const ArrowRight = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
);

/** Image carousel shared by the spotlight and tile cards. */
function Gallery({ images: allImages, title, category }) {
  const [idx, setIdx] = useState(0);
  // Drop any photo that fails to load so the carousel never shows a broken image.
  const [failed, setFailed] = useState(() => new Set());
  const images = (allImages || []).filter((src) => !failed.has(src));
  const count = images.length;
  const markFailed = (src) => {
    setFailed((prev) => new Set(prev).add(src));
    setIdx(0);
  };

  if (!count) {
    return (
      <div className="pd-gallery pd-gallery--empty">
        <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
      </div>
    );
  }

  const go = (next) => setIdx((next + count) % count);

  return (
    <div className="pd-gallery">
      <img
        key={images[Math.min(idx, count - 1)]}
        src={images[Math.min(idx, count - 1)]}
        alt={`${title} — image ${Math.min(idx, count - 1) + 1} of ${count}`}
        loading="lazy"
        onError={() => markFailed(images[Math.min(idx, count - 1)])}
      />
      {category && <span className="pd-gallery-tag">{category}</span>}
      {count > 1 && (
        <>
          <button type="button" className="pd-nav pd-nav--prev" onClick={() => go(idx - 1)} aria-label="Previous image">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <button type="button" className="pd-nav pd-nav--next" onClick={() => go(idx + 1)} aria-label="Next image">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
          </button>
          <div className="pd-dots">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                className={i === idx ? 'active' : ''}
                onClick={() => setIdx(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === idx}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function actionFor(product, onSelect) {
  const isStore = product.id === 'pradeep-vegetables';
  const hasLink = product.link && product.link !== '#';
  if (isStore && onSelect) return { label: 'Open Store', onClick: onSelect };
  if (hasLink) return { label: 'Launch App', href: product.link };
  return null;
}

function Cta({ action, className = '' }) {
  if (!action) return <span className="pd-soon">Coming soon</span>;
  if (action.href) {
    return (
      <a href={action.href} target="_blank" rel="noopener noreferrer" className={`btn btn-primary ${className}`}>
        {action.label} <ArrowRight />
      </a>
    );
  }
  return (
    <button type="button" onClick={action.onClick} className={`btn btn-primary ${className}`}>
      {action.label} <ArrowRight />
    </button>
  );
}

/**
 * Wide product card: gallery left, details right. Every product (store, tools, …) uses this design.
 * `cover` replaces the image gallery (e.g. an illustration for a tool); `badge` is the second label (default "Featured").
 */
export function ProductSpotlight({ product, onSelect, cover, badge = 'Featured' }) {
  const { title, subtitle, description, category, pricing, images, tags, features } = product;
  const action = product.action || actionFor(product, onSelect);

  return (
    <article className="pd-spotlight">
      {cover || <Gallery images={images} title={title} category={category} />}

      <div className="pd-spot-body">
        <div className="pd-badges">
          <span className="pd-badge pd-badge--live"><span className="pd-live-dot" aria-hidden="true" />Live</span>
          {badge && <span className="pd-badge">{badge}</span>}
        </div>

        <h3 className="pd-spot-title">{title}</h3>
        {subtitle && <p className="pd-spot-subtitle">{subtitle}</p>}
        <p className="pd-spot-desc">{description}</p>

        {features?.length > 0 && (
          <ul className="pd-features">
            {features.map((f) => (
              <li key={f}>
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
                {f}
              </li>
            ))}
          </ul>
        )}

        {tags?.length > 0 && (
          <ul className="pd-tags" aria-label="Built with">
            {tags.map((t) => <li key={t}>{t}</li>)}
          </ul>
        )}

        <div className="pd-spot-footer">
          {pricing && (
            <span className="pd-price">
              <small>Pricing</small>
              {pricing}
            </span>
          )}
          <Cta action={action} className="pd-cta" />
        </div>
      </div>
    </article>
  );
}

/** Compact card for the grid. Pass `icon` (SVG node) instead of images for tools. */
export default function ProductCard({ product, onSelect, icon, tone = 'primary' }) {
  const { title, subtitle, description, category, images, tags } = product;
  const action = product.action || actionFor(product, onSelect);

  return (
    <article className={`pd-tile tone-${tone}`}>
      {icon ? (
        <div className="pd-tile-cover">
          <span className="pd-tile-icon" aria-hidden="true">{icon}</span>
          {category && <span className="pd-tile-category">{category}</span>}
        </div>
      ) : (
        <Gallery images={images} title={title} category={category} />
      )}
      <div className="pd-tile-body">
        <h3 className="pd-tile-title">{title}</h3>
        {subtitle && <p className="pd-tile-subtitle">{subtitle}</p>}
        <p className="pd-tile-desc">{description}</p>
        {tags?.length > 0 && (
          <ul className="pd-tags" aria-label="Built with">
            {tags.slice(0, 4).map((t) => <li key={t}>{t}</li>)}
          </ul>
        )}
        <div className="pd-tile-footer">
          <Cta action={action} className="btn-small" />
        </div>
      </div>
    </article>
  );
}
