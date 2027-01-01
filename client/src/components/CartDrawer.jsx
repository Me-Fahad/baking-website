import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, getFallbackImage, handleImageError } from '../lib/format';

export default function CartDrawer() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { items, subtotal, itemCount, drawerOpen, closeDrawer, updateQty, removeFromCart } =
    useCart();
  const { settings } = useSettings();
  const sym = settings.currencySymbol || '৳';
  const freeThreshold = settings.freeDeliveryThreshold || 2500;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const progress = freeThreshold > 0 ? Math.min(100, (subtotal / freeThreshold) * 100) : 100;

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-50 bg-brand-choco/40 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-brand-pink/20 px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-brand-berry" />
                <h2 className="font-display text-lg font-bold text-brand-choco sm:text-xl">
                  Your Bakery Box
                </h2>
                <span className="rounded-full bg-brand-pink-soft px-2.5 py-0.5 text-xs font-bold text-brand-berry">
                  {itemCount}
                </span>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-full text-brand-choco-muted transition hover:bg-brand-blush hover:text-brand-berry"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free delivery progress */}
            {items.length > 0 && freeThreshold > 0 && (
              <div className="border-b border-brand-pink/15 bg-brand-blush px-4 py-3 sm:px-6">
                <p className="mb-1.5 text-xs font-medium text-brand-choco-light">
                  {remainingForFree === 0
                    ? 'Yay! You unlocked FREE delivery across Chattogram!'
                    : `Add ${formatCurrency(remainingForFree, sym)} more for FREE delivery`}
                </p>
                <div className="h-2 overflow-hidden rounded-full bg-brand-pink/20">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-pink to-brand-berry transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-blush text-brand-pink">
                    <ShoppingBag className="h-9 w-9" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-brand-choco">
                    Your box is empty
                  </h3>
                  <p className="mt-1.5 max-w-xs text-sm text-brand-choco-muted">
                    Explore our freshly baked cakes, swirled cupcakes, and warm cookies.
                  </p>
                  <Link
                    to="/shop"
                    onClick={closeDrawer}
                    className="btn-primary mt-6"
                  >
                    Browse Menu
                  </Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  {items.map((item) => (
                    <li
                      key={item.key}
                      className="flex gap-3.5 rounded-2xl border border-brand-pink/15 bg-brand-cream p-3"
                    >
                      <img
                        key={item.image || item.key}
                        src={item.image || getFallbackImage(item.category || item.name)}
                        alt={item.name}
                        onError={(e) => handleImageError(e, item.category || item.name)}
                        className="h-16 w-16 shrink-0 rounded-xl object-cover sm:h-20 sm:w-20"
                      />
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/product/${item.slug || item.productId}`}
                              onClick={closeDrawer}
                              className="line-clamp-1 text-sm font-bold text-brand-choco hover:text-brand-berry"
                            >
                              {item.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.key)}
                              aria-label="Remove item"
                              className="text-brand-choco-muted/70 transition hover:text-red-500"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="mt-0.5 text-xs text-brand-choco-muted">
                            {item.weight} • {item.flavor}
                          </p>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center gap-1 rounded-full border border-brand-pink/25 bg-white p-0.5">
                            <button
                              type="button"
                              onClick={() => updateQty(item.key, item.qty - 1)}
                              className="flex h-6 w-6 items-center justify-center rounded-full text-brand-berry hover:bg-brand-blush"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[24px] text-center text-xs font-bold">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.key, item.qty + 1)}
                              className="flex h-6 w-6 items-center justify-center rounded-full text-brand-berry hover:bg-brand-blush"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold text-brand-berry">
                            {formatCurrency(item.price * item.qty, sym)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-brand-pink/20 bg-white px-4 py-4 sm:px-6 sm:py-5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-brand-choco-muted">
                    Subtotal
                  </span>
                  <span className="font-display text-2xl font-bold text-brand-choco">
                    {formatCurrency(subtotal, sym)}
                  </span>
                </div>
                <div className="grid gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      if (isAuthenticated) {
                        navigate('/checkout');
                      } else {
                        navigate('/login', { state: { from: '/checkout' } });
                      }
                    }}
                    className="btn-primary w-full"
                  >
                    Proceed to Checkout
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link
                    to="/cart"
                    onClick={closeDrawer}
                    className="btn-outline w-full !py-2.5"
                  >
                    View Full Cart
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
