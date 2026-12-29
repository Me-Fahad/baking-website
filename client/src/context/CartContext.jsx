import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { getEffectivePrice, getProductImage } from '../lib/format';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'nkd_cart_items_v1';

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage error
    }
  }, [items]);

  const addToCart = (product, options = {}) => {
    if (!product) return;
    const weight =
      options.weight || product.weightOptions?.[0]?.label || '1 lb';
    const flavor =
      options.flavor || product.flavorOptions?.[0] || 'Classic';
    const qty = Math.max(1, Number(options.qty) || 1);
    const unitPrice = getEffectivePrice(product, weight);
    const key = `${product._id}::${weight}::${flavor}`;

    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      const maxStock = product.stock ?? 99;
      if (existing) {
        const nextQty = Math.min(maxStock, existing.qty + qty);
        return prev.map((i) =>
          i.key === key
            ? { ...i, qty: nextQty, price: unitPrice, stock: maxStock }
            : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product._id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          image: getProductImage(product),
          price: unitPrice,
          weight,
          flavor,
          qty: Math.min(maxStock, qty),
          stock: maxStock,
        },
      ];
    });

    if (!options.silent) {
      toast.success(`Added ${product.name} to your box!`);
    }
    if (options.openDrawer !== false) {
      setDrawerOpen(true);
    }
  };

  const updateQty = (key, nextQty) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const clamped = Math.min(item.stock ?? 99, Number(nextQty) || 0);
          return { ...item, qty: clamped };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const removeFromCart = (key) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => {
    setItems([]);
  };

  const summary = useMemo(() => {
    const itemCount = items.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    return { itemCount, subtotal };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount: summary.itemCount,
        subtotal: summary.subtotal,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
