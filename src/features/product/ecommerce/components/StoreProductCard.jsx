import React, { useState } from 'react';
import SafeImage, { storeImageFallbacks } from '../../../../components/SafeImage';
import QuantityStepper from './QuantityStepper';

export default function StoreProductCard({ product, getQuantity, onAddToCart, onUpdateQuantity, t = (s) => s }) {
  const { id, name, description, category, image, price, sizes, prices, ingredients, isBestseller } = product;
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);

  // Get current active price based on size index
  const activePrice = prices && prices[selectedSizeIdx] !== undefined ? prices[selectedSizeIdx] : price;
  const activeSize = sizes && sizes[selectedSizeIdx] ? sizes[selectedSizeIdx] : "Standard";

  const handleSizeClick = (e, index) => {
    e.stopPropagation();
    setSelectedSizeIdx(index);
  };

  const quantity = getQuantity ? getQuantity(activeSize) : 0;

  const hasSizes = sizes && sizes.length > 1;
  const shownIngredients = (ingredients || []).filter(
    (ing) => ing && ing.toLowerCase() !== String(name).toLowerCase()
  );

  return (
    <article className="store-product-card">
      {/* Photo */}
      <div className="store-product-img-wrapper">
        <SafeImage
          src={image}
          fallbacks={storeImageFallbacks(id)}
          alt={name}
          className="store-product-img"
          loading="lazy"
        />
        {isBestseller && (
          <span className="store-bestseller-badge">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            {t("Bestseller")}
          </span>
        )}
        {category && <span className="store-product-category">{t(category)}</span>}
      </div>

      {/* Details */}
      <div className="store-product-info">
        <h3 className="store-product-title">{name}</h3>
        <p className="store-product-desc" title={description}>{description}</p>

        {shownIngredients.length > 0 && (
          <p className="store-product-contains">
            <span>{t("Contains")}:</span> {shownIngredients.join(', ')}
          </p>
        )}

        {/* Portion: segmented control */}
        {hasSizes && (
          <div className="store-size-seg" role="radiogroup" aria-label={t("Select Portion")}>
            {sizes.map((size, index) => (
              <button
                key={size}
                type="button"
                role="radio"
                aria-checked={index === selectedSizeIdx}
                className={index === selectedSizeIdx ? 'active' : ''}
                onClick={(e) => handleSizeClick(e, index)}
              >
                {size}
              </button>
            ))}
          </div>
        )}

        {/* Price + add */}
        <div className="store-card-footer">
          <div className="store-price-container">
            <span className="store-price-amt">₹{activePrice}</span>
            <span className="store-price-unit">{t("for")} {activeSize}</span>
          </div>
          <QuantityStepper
            quantity={quantity}
            onAdd={() => onAddToCart(activeSize, activePrice)}
            onChange={(qty) => onUpdateQuantity(activeSize, qty)}
            addLabel={t("Add")}
            itemLabel={`${name} (${activeSize})`}
          />
        </div>
      </div>
    </article>
  );
}
