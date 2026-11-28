import { useState, useEffect } from 'react';
import { readStored, writeStored } from '../../../../utils/storage';

const CART_KEY = 'j2n_store_cart';

function loadCart() {
  const saved = readStored(CART_KEY, []);
  return Array.isArray(saved) ? saved : [];
}

export function useCart() {
  const [cartItems, setCartItems] = useState(loadCart);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    writeStored(CART_KEY, cartItems);
  }, [cartItems]);

  // `product` must carry the English name; the Tamil name is kept
  // separately for display so the order message stays in one language.
  const addToCart = (product, size, price) => {
    setCartItems((prevItems) => {
      const exists = prevItems.some((item) => item.id === product.id && item.size === size);
      if (exists) {
        return prevItems.map((item) =>
          item.id === product.id && item.size === size
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prevItems,
        {
          id: product.id,
          name: product.name,
          nameTa: product.nameTa || '',
          size,
          price,
          image: product.image,
          quantity: 1
        }
      ];
    });
  };

  const removeItem = (productId, size) => {
    setCartItems((prevItems) =>
      prevItems.filter((item) => !(item.id === productId && item.size === size))
    );
  };

  const updateQuantity = (productId, size, quantity) => {
    if (quantity <= 0) {
      removeItem(productId, size);
      return;
    }
    setCartItems((prevItems) =>
      prevItems.map((item) =>
        item.id === productId && item.size === size ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => setCartItems([]);

  const totalItemsCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return {
    cartItems,
    cartOpen,
    setCartOpen,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    totalItemsCount
  };
}
