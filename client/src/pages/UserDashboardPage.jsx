import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, User as UserIcon, Save, RotateCw, XCircle, Loader2, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  PaymentMethodBadge,
  RoleBadge,
} from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency, formatDateTime, getFallbackImage, handleImageError } from '../lib/format';

const TRACK_STEPS = ['Pending', 'Baking', 'Out for Delivery', 'Delivered'];

export default function UserDashboardPage() {
  const { user, isAdmin, updateProfile } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const sym = settings.currencySymbol || '৳';

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [activeTab, setActiveTab] = useState('orders');
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || 'Chattogram',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const { data } = await api.get('/orders/my');
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not load orders.');
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Cancel this pending order?')) return;
    try {
      const { data } = await api.patch(`/orders/${orderId}/cancel`);
      toast.success(data.message || 'Order cancelled.');
      loadOrders();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not cancel order.');
    }
  };

  const handleRetryPayment = async (orderId) => {
    try {
      const { data } = await api.post(`/payments/sslcommerz/retry/${orderId}`);
      if (data.mode === 'simulation') {
        try {
          const target = data.gatewayUrl.startsWith('/')
            ? data.gatewayUrl
            : (() => {
                const url = new URL(data.gatewayUrl);
                return `${url.pathname}${url.search}`;
              })();
          navigate(target);
        } catch {
          navigate(
            `/payment/sandbox?orderId=${encodeURIComponent(
              data.orderId || orderId
            )}&tranId=${encodeURIComponent(data.transactionId || '')}`
          );
        }
      } else if (data.gatewayUrl) {
        window.location.href = data.gatewayUrl;
      } else {
        toast.error('Could not open payment gateway.');
      }
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not restart payment.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="mb-8 flex flex-col justify-between gap-4 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:p-6">
        <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-berry to-brand-pink font-display text-xl font-bold text-white shadow-sm sm:h-16 sm:w-16 sm:text-2xl">
            {user?.name?.charAt(0)?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-xl font-bold text-brand-choco sm:text-3xl">
                {user?.name}
              </h1>
              <RoleBadge role={user?.role} />
            </div>
            <p className="break-all text-xs text-brand-choco-muted sm:text-sm">{user?.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {isAdmin && (
            <Link to="/admin" className="btn-primary !py-2.5">
              <ShieldCheck className="h-4 w-4" />
              Open Admin Dashboard
            </Link>
          )}
          <Link to="/shop" className="btn-outline !py-2.5">
            Order More Treats
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
            activeTab === 'orders'
              ? 'bg-brand-berry text-white shadow-sm'
              : 'bg-white text-brand-choco hover:bg-brand-pink-soft'
          }`}
        >
          <Package className="h-4 w-4" />
          Order History ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
            activeTab === 'profile'
              ? 'bg-brand-berry text-white shadow-sm'
              : 'bg-white text-brand-choco hover:bg-brand-pink-soft'
          }`}
        >
          <UserIcon className="h-4 w-4" />
          Profile Settings
        </button>
      </div>

      {/* Orders Tab */}
      {activeTab === 'orders' ? (
        loadingOrders ? (
          <LoadingSpinner message="Loading your bakery orders..." />
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-brand-pink/40 bg-white p-14 text-center">
            <Package className="mx-auto h-12 w-12 text-brand-pink" />
            <h2 className="mt-4 font-display text-2xl font-bold text-brand-choco">
              No orders yet
            </h2>
            <p className="mt-1.5 text-sm text-brand-choco-muted">
              Your first sweet box from Nayem&apos;s Kitchen Diary is just a click away!
            </p>
            <Link to="/shop" className="btn-primary mt-6">
              Browse Menu
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => {
              const currentStepIdx = TRACK_STEPS.indexOf(order.orderStatus);
              return (
                <article
                  key={order._id}
                  className="overflow-hidden rounded-3xl border border-brand-pink/20 bg-white shadow-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-pink/15 bg-brand-cream px-5 py-4">
                    <div>
                      <p className="font-mono text-sm font-bold text-brand-choco">
                        {order.orderNumber}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-brand-choco-muted">
                        <span>Placed {formatDateTime(order.createdAt)}</span>
                        <PaymentMethodBadge method={order.paymentMethod} />
                        {['bkash', 'nagad'].includes(
                          String(order.paymentMethod || '').toLowerCase()
                        ) &&
                          (order.paymentDetails?.transactionId || order.transactionId) && (
                            <span className="font-mono text-[11px] font-semibold text-brand-berry">
                              TrxID: {order.paymentDetails?.transactionId || order.transactionId}
                            </span>
                          )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <PaymentStatusBadge status={order.paymentStatus} />
                      <OrderStatusBadge status={order.orderStatus} />
                    </div>
                  </div>

                  {/* Progress Tracker */}
                  {order.orderStatus !== 'Cancelled' && (
                    <div className="border-b border-brand-pink/10 px-5 py-4">
                      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                        {TRACK_STEPS.map((step, idx) => {
                          const reached = currentStepIdx >= idx;
                          return (
                            <div key={step} className="text-center">
                              <div
                                className={`mx-auto mb-1.5 h-2 rounded-full transition ${
                                  reached
                                    ? 'bg-gradient-to-r from-brand-pink to-brand-berry'
                                    : 'bg-brand-pink/15'
                                }`}
                              />
                              <p
                                className={`text-[10px] font-bold leading-tight sm:text-[11px] ${
                                  reached ? 'text-brand-berry' : 'text-brand-choco-muted/60'
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Items */}
                  <div className="divide-y divide-brand-pink/10 px-5 py-3">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex items-center gap-3.5 py-2.5">
                        <img
                          key={item.image || `${order._id}-${i}`}
                          src={item.image || getFallbackImage(item.name)}
                          alt={item.name}
                          onError={(e) => handleImageError(e, item.name)}
                          className="h-14 w-14 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-brand-choco">
                            {item.name}
                          </p>
                          <p className="text-xs text-brand-choco-muted">
                            Qty {item.qty} • {item.weight} • {item.flavor}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-brand-choco">
                          {formatCurrency(item.price * item.qty, sym)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-pink/15 bg-brand-blush/60 px-4 py-4 sm:px-5">
                    <div className="min-w-0 break-words text-xs text-brand-choco-muted">
                      Deliver to:{' '}
                      <strong className="text-brand-choco">
                        {order.shippingAddress?.address}, {order.shippingAddress?.area && `${order.shippingAddress.area}, `}
                        {order.shippingAddress?.city}
                      </strong>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {order.paymentMethod === 'Online' &&
                        order.paymentStatus !== 'Paid' &&
                        order.orderStatus !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleRetryPayment(order._id)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-brand-berry px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-berry-dark"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                            Pay Now
                          </button>
                        )}
                      {order.orderStatus === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order._id)}
                          className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-3.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      )}
                      <span className="font-display text-xl font-extrabold text-brand-berry">
                        {formatCurrency(order.totalAmount, sym)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        /* Profile Settings Tab */
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl rounded-3xl border border-brand-pink/20 bg-white p-6 shadow-card sm:p-8"
        >
          <h2 className="font-display text-2xl font-bold text-brand-choco">
            Profile &amp; Delivery Info
          </h2>
          <p className="mt-1 text-sm text-brand-choco-muted">
            Pre-fills your details for faster checkout next time.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Full Name
              </label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="input-bakery"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Phone Number
              </label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="input-bakery"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                City
              </label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                className="input-bakery"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Default Delivery Address
              </label>
              <textarea
                rows={2}
                value={profileForm.address}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, address: e.target.value })
                }
                className="input-bakery resize-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="btn-primary mt-6"
          >
            {savingProfile ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Changes
          </button>
        </form>
      )}
    </div>
  );
}
