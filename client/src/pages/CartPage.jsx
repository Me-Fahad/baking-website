import { Link, useNavigate } from 'react-router-dom';
import { Plus, Minus, Trash2, ShoppingBag, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, getFallbackImage, handleImageError } from '../lib/format';

export default function CartPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { items, subtotal, updateQty, removeFromCart, clearCart } = useCart();
  const { settings } = useSettings();
  const sym = settings.currencySymbol || '৳';
  const freeThreshold = settings.freeDeliveryThreshold || 2500;
  const estimatedDelivery =
    subtotal >= freeThreshold ? 0 : settings.deliveryChargeInsideCity || 70;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-white text-brand-pink shadow-card">
          <ShoppingBag className="h-10 w-10" />
        </div>
        <h1 className="font-display text-3xl font-bold text-brand-choco">
          Your bakery box is empty
        </h1>
        <p className="mt-2 text-sm text-brand-choco-muted">
          Add a signature cake, cupcake box, or chewy cookies to start your order.
        </p>
        <Link to="/shop" className="btn-primary mt-7">
          Browse Bakery Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-brand-choco sm:text-4xl">
            Your Order Box
          </h1>
          <p className="mt-1 text-sm text-brand-choco-muted">
            Review your fresh selections before proceeding to checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-bold text-red-600 hover:underline"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {items.map((item) => (
            <div
              key={item.key}
              className="flex flex-col gap-4 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:p-5"
            >
              <Link to={`/product/${item.slug || item.productId}`} className="shrink-0">
                <img
                  key={item.image || item.key}
                  src={item.image || getFallbackImage(item.category || item.name)}
                  alt={item.name}
                  onError={(e) => handleImageError(e, item.category || item.name)}
                  className="h-24 w-24 rounded-2xl object-cover"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-pink">
                  {item.category}
                </span>
                <Link
                  to={`/product/${item.slug || item.productId}`}
                  className="block truncate font-display text-lg font-bold text-brand-choco hover:text-brand-berry"
                >
                  {item.name}
                </Link>
                <p className="mt-0.5 text-xs text-brand-choco-muted">
                  Size: <strong>{item.weight}</strong> • Flavor:{' '}
                  <strong>{item.flavor}</strong>
                </p>
                <p className="mt-1 text-sm font-bold text-brand-berry">
                  {formatCurrency(item.price, sym)} each
                </p>
              </div>

              <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
                <div className="inline-flex items-center gap-1 rounded-full border border-brand-pink/25 bg-brand-cream p-1">
                  <button
                    type="button"
                    onClick={() => updateQty(item.key, item.qty - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-brand-berry hover:bg-brand-pink-soft"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[28px] text-center text-sm font-bold">
                    {item.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.key, item.qty + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-brand-berry hover:bg-brand-pink-soft"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-display text-lg font-extrabold text-brand-choco">
                    {formatCurrency(item.price * item.qty, sym)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.key)}
                    aria-label="Remove"
                    className="rounded-full p-1.5 text-brand-choco-muted hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          <Link
            to="/shop"
            className="inline-flex items-center gap-2 pt-2 text-sm font-bold text-brand-berry hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Continue Shopping
          </Link>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 rounded-3xl border border-brand-pink/20 bg-white p-6 shadow-card">
            <h2 className="font-display text-xl font-bold text-brand-choco">
              Order Summary
            </h2>
            <div className="mt-5 space-y-3 border-b border-brand-pink/15 pb-5 text-sm">
              <div className="flex justify-between">
                <span className="text-brand-choco-muted">Subtotal</span>
                <span className="font-bold text-brand-choco">
                  {formatCurrency(subtotal, sym)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-choco-muted">
                  Est. Delivery (Chattogram)
                </span>
                <span className="font-bold text-emerald-700">
                  {estimatedDelivery === 0
                    ? 'FREE'
                    : formatCurrency(estimatedDelivery, sym)}
                </span>
              </div>
            </div>
            <div className="mt-5 flex items-baseline justify-between">
              <span className="text-base font-bold text-brand-choco">Total</span>
              <span className="font-display text-2xl font-extrabold text-brand-berry">
                {formatCurrency(subtotal + estimatedDelivery, sym)}
              </span>
            </div>
            <p className="mt-2 text-xs text-brand-choco-muted">
              Apply promo codes &amp; choose bKash / Nagad / Rocket / COD on the next step.
            </p>
            <button
              type="button"
              onClick={() => {
                if (isAuthenticated) {
                  navigate('/checkout');
                } else {
                  navigate('/login', { state: { from: '/checkout' } });
                }
              }}
              className="btn-primary mt-6 w-full !py-3.5"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
