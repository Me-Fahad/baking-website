import { useEffect, useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import {
  Banknote,
  ShieldCheck,
  Tag,
  AlertCircle,
  Loader2,
  MapPin,
  Copy,
  Check,
  Smartphone,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, CHATTOGRAM_AREAS, getFallbackImage, handleImageError } from '../lib/format';

// Update these numbers with your active bKash and Nagad personal numbers
const PAYMENT_NUMBERS = {
  bkash: '01936759028',
  nagad: '01936759028',
};

export default function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const sym = settings.currencySymbol || '৳';

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    area: 'GEC Circle',
    city: user?.city || 'Chattogram',
    note: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        phone: prev.phone || user.phone || '',
        address: prev.address || user.address || '',
        city: prev.city || user.city || 'Chattogram',
      }));
    }
  }, [user]);

  const handleCopyNumber = async () => {
    const number = PAYMENT_NUMBERS[paymentMethod];
    if (!number) return;
    try {
      await navigator.clipboard.writeText(number);
      setCopiedNumber(true);
      toast.success(`Copied ${number}`);
      setTimeout(() => setCopiedNumber(false), 1800);
    } catch {
      toast.success(`Send Money to ${number}`);
    }
  };

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: '/checkout' }} replace />;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-brand-choco">
          Nothing to check out yet
        </h1>
        <p className="mt-2 text-sm text-brand-choco-muted">
          Add delicious treats from our bakery menu first.
        </p>
        <Link to="/shop" className="btn-primary mt-6">
          Explore Menu
        </Link>
      </div>
    );
  }

  // Authoritative client preview (server always recomputes on submit)
  const isInsideChattogram =
    form.city.toLowerCase().includes('chattogram') ||
    form.city.toLowerCase().includes('chittagong');
  const discountAmount = appliedPromo
    ? Math.round((subtotal * appliedPromo.discountPercent) / 100)
    : 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const rawDelivery = isInsideChattogram
    ? settings.deliveryChargeInsideCity
    : settings.deliveryChargeOutsideCity;
  const deliveryFee =
    settings.freeDeliveryThreshold > 0 && discountedSubtotal >= settings.freeDeliveryThreshold
      ? 0
      : rawDelivery;
  const totalAmount = discountedSubtotal + deliveryFee;

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (
      settings.promoBanner?.enabled &&
      settings.promoBanner?.code?.toUpperCase() === code &&
      settings.promoBanner?.discountPercent > 0
    ) {
      setAppliedPromo({
        code,
        discountPercent: settings.promoBanner.discountPercent,
      });
      toast.success(`${code} applied! (${settings.promoBanner.discountPercent}% off)`);
    } else {
      toast.error('Invalid or expired promo code.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!settings.isStoreOpen) {
      toast.error(settings.closedMessage || 'Store is currently closed.');
      return;
    }
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim() || !form.city.trim()) {
      toast.error('Please fill out all required delivery fields.');
      return;
    }

    const isMobilePay = paymentMethod === 'bkash' || paymentMethod === 'nagad';
    const label = paymentMethod === 'bkash' ? 'bKash' : 'Nagad';
    if (isMobilePay) {
      if (!senderNumber.trim()) {
        toast.error(`Please enter your ${label} number.`);
        return;
      }
      if (!transactionId.trim()) {
        toast.error(`Please enter your ${label} Transaction ID (TrxID).`);
        return;
      }
    }

    setSubmitting(true);
    const payload = {
      items: items.map((i) => ({
        productId: i.productId,
        qty: i.qty,
        weight: i.weight,
        flavor: i.flavor,
      })),
      shippingAddress: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        area: form.area,
        city: form.city.trim(),
        note: form.note.trim(),
      },
      paymentMethod,
      ...(isMobilePay
        ? {
            paymentDetails: {
              senderNumber: senderNumber.trim(),
              transactionId: transactionId.trim().toUpperCase(),
            },
          }
        : {}),
      promoCode: appliedPromo?.code || '',
    };

    try {
      const { data } = await api.post('/orders', payload);
      clearCart();
      toast.success(data.message || 'Order placed successfully!');
      const statusParam = isMobilePay ? 'pending_verification' : 'cod';
      const trxParam = isMobilePay
        ? `&tranId=${encodeURIComponent(transactionId.trim().toUpperCase())}&method=${paymentMethod}`
        : '';
      navigate(
        `/payment/result?status=${statusParam}&orderId=${data.order._id}&orderNumber=${encodeURIComponent(
          data.order.orderNumber
        )}${trxParam}`
      );
    } catch (err) {
      toast.error(err.friendlyMessage || 'Order could not be placed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
          Almost Yours
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-brand-choco sm:text-4xl">
          Checkout
        </h1>
      </div>

      {!settings.isStoreOpen && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-900">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{settings.closedMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
        {/* Left: Shipping + Payment */}
        <div className="space-y-6 lg:col-span-7">
          {/* Shipping Address */}
          <div className="rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-7">
            <h2 className="mb-5 flex items-center gap-2 font-display text-xl font-bold text-brand-choco">
              <MapPin className="h-5 w-5 text-brand-berry" />
              Delivery Details
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                  Recipient Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Farhana Rahman"
                  className="input-bakery"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="017XX-XXXXXX"
                  className="input-bakery"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                  Street / House / Flat Address *
                </label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="House 14, Road 5, Apt 3B"
                  className="input-bakery"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                  City / District *
                </label>
                <select
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input-bakery"
                >
                  <option value="Chattogram">Chattogram (Inside City — ৳{settings.deliveryChargeInsideCity})</option>
                  <option value="Dhaka">Dhaka (৳{settings.deliveryChargeOutsideCity})</option>
                  <option value="Sylhet">Sylhet (৳{settings.deliveryChargeOutsideCity})</option>
                  <option value="Cox's Bazar">Cox&apos;s Bazar (৳{settings.deliveryChargeOutsideCity})</option>
                  <option value="Other City">Other District (৳{settings.deliveryChargeOutsideCity})</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                  Area / Neighborhood
                </label>
                {isInsideChattogram ? (
                  <select
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    className="input-bakery"
                  >
                    {CHATTOGRAM_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    placeholder="Area / Thana"
                    className="input-bakery"
                  />
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                  Cake Message / Delivery Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder='e.g. Write "Happy Birthday!" on the cake board, deliver around 6 PM'
                  className="input-bakery resize-none"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-7">
            <h2 className="mb-5 flex items-center gap-2 font-display text-xl font-bold text-brand-choco">
              <ShieldCheck className="h-5 w-5 text-brand-berry" />
              Payment Method
            </h2>

            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('bkash')}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  paymentMethod === 'bkash'
                    ? 'border-[#E2136E] bg-[#E2136E]/5'
                    : 'border-brand-pink/20 bg-brand-cream hover:border-brand-pink'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Smartphone className="h-5 w-5 text-[#E2136E]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E2136E]" />
                </div>
                <p className="mt-3 text-sm font-bold text-brand-choco">bKash</p>
                <p className="mt-1 text-xs text-brand-choco-muted">
                  Send Money &amp; TrxID
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('nagad')}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  paymentMethod === 'nagad'
                    ? 'border-[#F7941D] bg-[#F7941D]/10'
                    : 'border-brand-pink/20 bg-brand-cream hover:border-brand-pink'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Smartphone className="h-5 w-5 text-[#F7941D]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F7941D]" />
                </div>
                <p className="mt-3 text-sm font-bold text-brand-choco">Nagad</p>
                <p className="mt-1 text-xs text-brand-choco-muted">
                  Send Money &amp; TrxID
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  paymentMethod === 'cod'
                    ? 'border-brand-berry bg-brand-pink-soft/50'
                    : 'border-brand-pink/20 bg-brand-cream hover:border-brand-pink'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Banknote className="h-5 w-5 text-brand-berry" />
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Popular
                  </span>
                </div>
                <p className="mt-3 text-sm font-bold text-brand-choco">
                  Cash on Delivery (COD)
                </p>
                <p className="mt-1 text-xs text-brand-choco-muted">
                  Pay cash upon delivery
                </p>
              </button>
            </div>

            {(paymentMethod === 'bkash' || paymentMethod === 'nagad') && (
              <div className="mt-5 space-y-4 rounded-2xl border border-brand-berry/20 bg-brand-blush p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-brand-berry">
                      Send Money to {paymentMethod === 'bkash' ? 'bKash' : 'Nagad'}:{' '}
                      <span className="font-mono text-base text-brand-choco">
                        {PAYMENT_NUMBERS[paymentMethod]}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-brand-choco-muted">
                      Amount to send:{' '}
                      <strong className="text-brand-berry">
                        {formatCurrency(totalAmount, sym)}
                      </strong>{' '}
                      — then enter your sender number and Transaction ID below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyNumber}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand-berry/25 bg-white px-3.5 py-1.5 text-xs font-bold text-brand-berry transition hover:bg-brand-pink-soft"
                  >
                    {copiedNumber ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedNumber ? 'Copied' : 'Copy Number'}
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                      Your {paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="e.g. 01712345678"
                      className="input-bakery bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                      Transaction ID (TrxID) *
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                      placeholder="e.g. BL74K92X1Q"
                      className="input-bakery bg-white font-mono uppercase"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-7">
            <h2 className="font-display text-xl font-bold text-brand-choco">
              Your Order ({items.reduce((s, i) => s + i.qty, 0)} items)
            </h2>

            <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
              {items.map((item) => (
                <li key={item.key} className="flex items-center gap-3">
                  <img
                    key={item.image || item.key}
                    src={item.image || getFallbackImage(item.category || item.name)}
                    alt={item.name}
                    onError={(e) => handleImageError(e, item.category || item.name)}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-brand-choco">
                      {item.name}
                    </p>
                    <p className="text-xs text-brand-choco-muted">
                      {item.qty} × {item.weight} • {item.flavor}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-brand-berry">
                    {formatCurrency(item.price * item.qty, sym)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Promo Code */}
            <div className="mt-5 border-t border-brand-pink/15 pt-5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-pink" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder={`Promo code (try ${settings.promoBanner?.code || 'SWEET10'})`}
                    className="input-bakery !py-2.5 pl-10 uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="btn-outline w-full !px-5 !py-2.5 sm:w-auto"
                >
                  Apply
                </button>
              </div>
              {appliedPromo && (
                <p className="mt-2 text-xs font-semibold text-emerald-700">
                  Code {appliedPromo.code} applied ({appliedPromo.discountPercent}% discount)
                </p>
              )}
            </div>

            {/* Totals */}
            <div className="mt-5 space-y-2.5 border-t border-brand-pink/15 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-brand-choco-muted">Subtotal</span>
                <span className="font-semibold">{formatCurrency(subtotal, sym)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo Discount</span>
                  <span className="font-semibold">
                    -{formatCurrency(discountAmount, sym)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-brand-choco-muted">
                  Delivery ({isInsideChattogram ? 'Chattogram' : 'Outside City'})
                </span>
                <span className="font-semibold">
                  {deliveryFee === 0 ? (
                    <span className="text-emerald-700">FREE</span>
                  ) : (
                    formatCurrency(deliveryFee, sym)
                  )}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-brand-pink/15 pt-3">
                <span className="text-base font-bold text-brand-choco">Total Payable</span>
                <span className="font-display text-2xl font-extrabold text-brand-berry">
                  {formatCurrency(totalAmount, sym)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !settings.isStoreOpen}
              className="btn-primary mt-6 w-full !py-3.5 !text-base"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Processing...
                </>
              ) : (
                `Place Order • ${formatCurrency(totalAmount, sym)}`
              )}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
