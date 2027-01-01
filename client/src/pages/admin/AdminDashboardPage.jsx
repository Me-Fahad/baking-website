import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  CakeSlice,
  ShoppingBag,
  Users,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Search,
  Shield,
  Save,
  Loader2,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import AdminOverview from './AdminOverview';
import ProductModal from './ProductModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  PaymentMethodBadge,
  RoleBadge,
} from '../../components/StatusBadge';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  ORDER_STATUSES,
  getProductImage,
  handleImageError,
} from '../../lib/format';

export default function AdminDashboardPage() {
  const { user, isSuperAdmin } = useAuth();
  const { settings, setSettings: setGlobalSettings, refreshSettings } = useSettings();
  const sym = settings.currencySymbol || '৳';

  const [tab, setTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data states
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [usersList, setUsersList] = useState([]);

  // Filters
  const [productSearch, setProductSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // Modals & forms
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [settingsForm, setSettingsForm] = useState(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const reqs = [
        api.get('/admin/overview'),
        api.get('/products?limit=100'),
        api.get('/orders?limit=100'),
      ];
      if (isSuperAdmin) {
        reqs.push(api.get('/admin/analytics'));
        reqs.push(api.get('/users'));
      }
      const results = await Promise.all(reqs);
      setOverview(results[0].data.overview);
      setProducts(results[1].data.products || []);
      setOrders(results[2].data.orders || []);
      if (isSuperAdmin) {
        setAnalytics(results[3].data.analytics);
        setUsersList(results[4].data.users || []);
      }
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Product actions
  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}" from the bakery menu?`)) return;
    try {
      const { data } = await api.delete(`/products/${product._id}`);
      toast.success(data.message || 'Product deleted.');
      loadAll();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Delete failed.');
    }
  };

  // Order status / payment verification update
  const handleOrderStatusChange = async (orderId, nextStatus, paymentStatus = undefined) => {
    try {
      const payload = {};
      if (nextStatus) payload.orderStatus = nextStatus;
      if (paymentStatus) payload.paymentStatus = paymentStatus;
      const { data } = await api.patch(`/orders/${orderId}/status`, payload);
      toast.success(
        paymentStatus === 'Paid' && !nextStatus
          ? 'Payment marked as Paid!'
          : data.message || 'Order status updated.'
      );
      loadAll();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not update status.');
    }
  };

  // Super Admin user role change
  const handleChangeRole = async (targetUser, newRole) => {
    const label = newRole === 'admin' ? 'promote to Admin' : 'demote to Customer';
    if (!window.confirm(`Are you sure you want to ${label}: ${targetUser.name}?`)) return;
    try {
      const { data } = await api.patch(`/users/${targetUser._id}/role`, {
        role: newRole,
      });
      toast.success(data.message || 'Role updated.');
      loadAll();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Role update failed.');
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Permanently delete user "${targetUser.email}"?`)) return;
    try {
      const { data } = await api.delete(`/users/${targetUser._id}`);
      toast.success(data.message || 'User removed.');
      loadAll();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not delete user.');
    }
  };

  // Super Admin site settings save
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const { data } = await api.put('/settings', settingsForm);
      setGlobalSettings(data.settings);
      refreshSettings();
      toast.success(data.message || 'Store settings updated!');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const navItems = [
    { id: 'overview', label: isSuperAdmin ? 'Analytics Overview' : 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: CakeSlice, count: products.length },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, count: orders.length },
    ...(isSuperAdmin
      ? [
          { id: 'users', label: 'Users & Roles', icon: Users, count: usersList.length },
          { id: 'settings', label: 'Site Settings', icon: Settings },
        ]
      : []),
  ];

  // Filtered views
  const filteredProducts = products.filter((p) => {
    if (!productSearch.trim()) return true;
    const q = productSearch.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  });

  const filteredOrders = orders.filter((o) => {
    if (orderFilter !== 'All' && o.orderStatus !== orderFilter) return false;
    if (!orderSearch.trim()) return true;
    const q = orderSearch.toLowerCase();
    return (
      o.orderNumber?.toLowerCase().includes(q) ||
      o.shippingAddress?.name?.toLowerCase().includes(q) ||
      o.shippingAddress?.phone?.toLowerCase().includes(q) ||
      o.paymentDetails?.transactionId?.toLowerCase().includes(q) ||
      o.paymentDetails?.senderNumber?.toLowerCase().includes(q)
    );
  });

  const filteredUsers = usersList.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-brand-pink/15 p-5">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="Logo"
            className="h-11 w-11 rounded-full border-2 border-brand-pink/40 object-cover"
          />
          <div>
            <p className="font-script text-lg text-brand-choco">Kitchen Panel</p>
            <RoleBadge role={user?.role} />
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold transition ${
                active
                  ? 'bg-brand-berry text-white shadow-sm'
                  : 'text-brand-choco-light hover:bg-brand-blush hover:text-brand-berry'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <item.icon className="h-4 w-4" />
                {item.label}
              </span>
              {item.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-brand-pink-soft text-brand-berry'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-brand-pink/15 p-4">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-brand-berry hover:bg-brand-blush"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Storefront
        </Link>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex min-h-[78vh] gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 overflow-hidden rounded-3xl border border-brand-pink/20 bg-white shadow-card lg:block">
          {SidebarContent}
        </aside>

        {/* Mobile Sidebar Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-brand-choco/40"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto bg-white shadow-2xl">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="absolute right-3 top-3 rounded-full p-2 hover:bg-brand-blush"
              >
                <X className="h-5 w-5" />
              </button>
              {SidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <div className="min-w-0 flex-1 space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-brand-pink/20 bg-white px-4 py-4 shadow-card sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="shrink-0 rounded-xl border border-brand-pink/25 p-2 text-brand-berry lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-xl font-bold text-brand-choco sm:text-2xl">
                  {navItems.find((n) => n.id === tab)?.label}
                </h1>
                <p className="break-all text-xs text-brand-choco-muted">
                  Signed in as {user?.name} ({user?.email})
                </p>
              </div>
            </div>

            {tab === 'products' && (
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setProductModalOpen(true);
                }}
                className="btn-primary !py-2.5"
              >
                <Plus className="h-4 w-4" />
                Add Product
              </button>
            )}
          </div>

          {loading ? (
            <LoadingSpinner message="Loading bakery control center..." />
          ) : (
            <>
              {/* Overview */}
              {tab === 'overview' && (
                <AdminOverview
                  isSuperAdmin={isSuperAdmin}
                  overview={overview}
                  analytics={analytics}
                  currencySymbol={sym}
                  onNavigateTab={setTab}
                />
              )}

              {/* Products CRUD */}
              {tab === 'products' && (
                <div className="min-w-0 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full max-w-sm">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-choco-muted" />
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Search products or categories..."
                        className="input-bakery !py-2.5 pl-10"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-brand-pink/15 text-xs uppercase tracking-wider text-brand-choco-muted">
                          <th className="pb-3 font-bold">Item</th>
                          <th className="pb-3 font-bold">Category</th>
                          <th className="pb-3 font-bold">Price</th>
                          <th className="pb-3 font-bold">Stock</th>
                          <th className="pb-3 font-bold">Flags</th>
                          <th className="pb-3 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-pink/10">
                        {filteredProducts.map((p) => (
                          <tr key={p._id} className="hover:bg-brand-cream/50">
                            <td className="py-3">
                              <div className="flex items-center gap-3">
                                <img
                                  key={getProductImage(p)}
                                  src={getProductImage(p)}
                                  alt={p.name}
                                  onError={(e) => handleImageError(e, p.category || p.name)}
                                  className="h-12 w-12 rounded-xl object-cover"
                                />
                                <div>
                                  <p className="font-bold text-brand-choco">{p.name}</p>
                                  <p className="text-xs text-brand-choco-muted">
                                    {p.weightOptions?.length || 1} size options • {p.soldCount || 0} sold
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3">
                              <span className="rounded-full bg-brand-pink-soft px-2.5 py-1 text-xs font-semibold text-brand-berry">
                                {p.category}
                              </span>
                            </td>
                            <td className="py-3">
                              <p className="font-bold text-brand-berry">
                                {formatCurrency(p.discountPrice ?? p.price, sym)}
                              </p>
                              {p.discountPrice && (
                                <p className="text-xs text-brand-choco-muted line-through">
                                  {formatCurrency(p.price, sym)}
                                </p>
                              )}
                            </td>
                            <td className="py-3">
                              <span
                                className={`badge-pill text-xs ${
                                  p.stock === 0
                                    ? 'bg-red-100 text-red-700'
                                    : p.stock <= 5
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {p.stock} left
                              </span>
                            </td>
                            <td className="py-3 text-xs">
                              <div className="flex flex-wrap gap-1">
                                {p.isFeatured && (
                                  <span className="rounded bg-purple-50 px-2 py-0.5 font-semibold text-purple-700">
                                    Featured
                                  </span>
                                )}
                                {p.isBestSeller && (
                                  <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                                    Best Seller
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProduct(p);
                                    setProductModalOpen(true);
                                  }}
                                  className="rounded-xl border border-brand-pink/25 p-2 text-brand-berry hover:bg-brand-pink-soft"
                                  title="Edit"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(p)}
                                  className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                                  title="Delete"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Orders Management */}
              {tab === 'orders' && (
                <div className="min-w-0 space-y-4 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-wrap gap-1.5">
                      {['All', ...ORDER_STATUSES].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setOrderFilter(st)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                            orderFilter === st
                              ? 'bg-brand-berry text-white'
                              : 'bg-brand-blush text-brand-choco-light hover:bg-brand-pink-soft'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full md:w-64">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-choco-muted" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Order #, name, or phone"
                        className="input-bakery !py-2 pl-10"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-brand-pink/15 uppercase tracking-wider text-brand-choco-muted">
                          <th className="pb-3 font-bold">Order Info</th>
                          <th className="pb-3 font-bold">Customer &amp; Delivery</th>
                          <th className="pb-3 font-bold">Items</th>
                          <th className="pb-3 font-bold">Payment</th>
                          <th className="pb-3 font-bold">Total</th>
                          <th className="pb-3 font-bold">Kitchen Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-pink/10">
                        {filteredOrders.map((o) => (
                          <tr key={o._id} className="align-top hover:bg-brand-cream/40">
                            <td className="py-3.5 pr-3">
                              <p className="font-mono font-bold text-brand-choco">
                                {o.orderNumber}
                              </p>
                              <p className="mt-0.5 text-[11px] text-brand-choco-muted">
                                {formatDateTime(o.createdAt)}
                              </p>
                            </td>
                            <td className="py-3.5 pr-3">
                              <p className="font-bold text-brand-choco">
                                {o.shippingAddress?.name}
                              </p>
                              <p className="text-brand-choco-muted">
                                {o.shippingAddress?.phone}
                              </p>
                              <p className="mt-0.5 max-w-[200px] text-[11px] text-brand-choco-muted">
                                {o.shippingAddress?.address}, {o.shippingAddress?.city}
                              </p>
                            </td>
                            <td className="py-3.5 pr-3">
                              <ul className="space-y-0.5">
                                {o.items.map((it, i) => (
                                  <li key={i} className="text-brand-choco">
                                    <strong>{it.qty}×</strong> {it.name}{' '}
                                    <span className="text-brand-choco-muted">
                                      ({it.weight})
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </td>
                            <td className="py-3.5 pr-3">
                              <div className="flex flex-col items-start gap-1.5">
                                <PaymentMethodBadge method={o.paymentMethod} />
                                <PaymentStatusBadge status={o.paymentStatus} />
                                {['bkash', 'nagad'].includes(
                                  String(o.paymentMethod || '').toLowerCase()
                                ) && (
                                  <div className="mt-1 space-y-0.5 rounded-xl border border-brand-pink/20 bg-brand-blush px-2.5 py-1.5 text-[11px] text-brand-choco">
                                    <p>
                                      <span className="text-brand-choco-muted">From:</span>{' '}
                                      <span className="font-mono font-bold">
                                        {o.paymentDetails?.senderNumber || '—'}
                                      </span>
                                    </p>
                                    <p className="break-all">
                                      <span className="text-brand-choco-muted">TrxID:</span>{' '}
                                      <span className="font-mono font-bold text-brand-berry">
                                        {o.paymentDetails?.transactionId ||
                                          o.transactionId ||
                                          '—'}
                                      </span>
                                    </p>
                                  </div>
                                )}
                                {o.paymentStatus === 'pending_verification' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOrderStatusChange(o._id, null, 'Paid')
                                    }
                                    className="mt-0.5 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-700"
                                  >
                                    Mark Paid
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 pr-3 font-display text-base font-bold text-brand-berry">
                              {formatCurrency(o.totalAmount, sym)}
                            </td>
                            <td className="py-3.5">
                              <div className="space-y-1.5">
                                <OrderStatusBadge status={o.orderStatus} />
                                <select
                                  value={o.orderStatus}
                                  onChange={(e) =>
                                    handleOrderStatusChange(o._id, e.target.value)
                                  }
                                  className="block rounded-xl border border-brand-pink/30 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-choco outline-none focus:border-brand-berry"
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {filteredOrders.length === 0 && (
                      <p className="py-10 text-center text-sm text-brand-choco-muted">
                        No orders match your filter.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Super Admin: Users & Role Management */}
              {tab === 'users' && isSuperAdmin && (
                <div className="min-w-0 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full max-w-sm">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-choco-muted" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search name, email, or role..."
                        className="input-bakery !py-2.5 pl-10"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-brand-pink/15 uppercase tracking-wider text-brand-choco-muted">
                          <th className="pb-3 font-bold">User</th>
                          <th className="pb-3 font-bold">Joined</th>
                          <th className="pb-3 font-bold">Orders</th>
                          <th className="pb-3 font-bold">Total Spent</th>
                          <th className="pb-3 font-bold">Role</th>
                          <th className="pb-3 text-right font-bold">Manage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-pink/10">
                        {filteredUsers.map((u) => {
                          const isSelf = u._id === user?._id;
                          return (
                            <tr key={u._id} className="hover:bg-brand-cream/40">
                              <td className="py-3.5 pr-3">
                                <p className="text-sm font-bold text-brand-choco">
                                  {u.name} {isSelf && <span className="text-xs text-brand-pink">(You)</span>}
                                </p>
                                <p className="text-brand-choco-muted">{u.email}</p>
                              </td>
                              <td className="py-3.5 pr-3 text-brand-choco-muted">
                                {formatDate(u.createdAt)}
                              </td>
                              <td className="py-3.5 pr-3 font-bold text-brand-choco">
                                {u.orderCount || 0}
                              </td>
                              <td className="py-3.5 pr-3 font-bold text-brand-berry">
                                {formatCurrency(u.totalSpent || 0, sym)}
                              </td>
                              <td className="py-3.5 pr-3">
                                <RoleBadge role={u.role} />
                              </td>
                              <td className="py-3.5 text-right">
                                {u.role === 'superadmin' || isSelf ? (
                                  <span className="text-[11px] font-semibold text-brand-choco-muted">
                                    Protected
                                  </span>
                                ) : (
                                  <div className="inline-flex items-center gap-2">
                                    {u.role === 'user' ? (
                                      <button
                                        type="button"
                                        onClick={() => handleChangeRole(u, 'admin')}
                                        className="inline-flex items-center gap-1 rounded-full bg-brand-pink-soft px-3 py-1.5 font-bold text-brand-berry hover:bg-brand-berry hover:text-white"
                                      >
                                        <Shield className="h-3.5 w-3.5" />
                                        Make Admin
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleChangeRole(u, 'user')}
                                        className="inline-flex items-center gap-1 rounded-full border border-brand-pink/30 bg-white px-3 py-1.5 font-bold text-brand-choco hover:bg-brand-blush"
                                      >
                                        Demote to User
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteUser(u)}
                                      className="rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                      title="Delete account"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Super Admin: Site Settings */}
              {tab === 'settings' && isSuperAdmin && (
                <form
                  onSubmit={handleSaveSettings}
                  className="max-w-3xl space-y-6 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-pink/15 pb-5">
                    <div>
                      <h2 className="font-display text-xl font-bold text-brand-choco">
                        Store Availability
                      </h2>
                      <p className="text-xs text-brand-choco-muted">
                        Pause checkout instantly if your bakery ovens are booked out.
                      </p>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-brand-blush px-4 py-2">
                      <input
                        type="checkbox"
                        checked={Boolean(settingsForm.isStoreOpen)}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            isStoreOpen: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-brand-berry"
                      />
                      <span className="text-sm font-bold text-brand-choco">
                        {settingsForm.isStoreOpen ? 'Store Open' : 'Store Closed'}
                      </span>
                    </label>
                  </div>

                  {!settingsForm.isStoreOpen && (
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                        Closed Announcement Message
                      </label>
                      <input
                        type="text"
                        value={settingsForm.closedMessage || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            closedMessage: e.target.value,
                          })
                        }
                        className="input-bakery"
                      />
                    </div>
                  )}

                  {/* Delivery charges */}
                  <div>
                    <h3 className="mb-3 font-display text-lg font-bold text-brand-choco">
                      Delivery Charges (৳)
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-brand-choco-light">
                          Inside Chattogram
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={settingsForm.deliveryChargeInsideCity ?? 70}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              deliveryChargeInsideCity: Number(e.target.value),
                            })
                          }
                          className="input-bakery"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-brand-choco-light">
                          Outside City
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={settingsForm.deliveryChargeOutsideCity ?? 150}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              deliveryChargeOutsideCity: Number(e.target.value),
                            })
                          }
                          className="input-bakery"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-brand-choco-light">
                          Free Delivery Over
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={settingsForm.freeDeliveryThreshold ?? 2500}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              freeDeliveryThreshold: Number(e.target.value),
                            })
                          }
                          className="input-bakery"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Promo Banner */}
                  <div className="space-y-3 border-t border-brand-pink/15 pt-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-bold text-brand-choco">
                        Promo Banner &amp; Coupon
                      </h3>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={Boolean(settingsForm.promoBanner?.enabled)}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              promoBanner: {
                                ...settingsForm.promoBanner,
                                enabled: e.target.checked,
                              },
                            })
                          }
                          className="h-4 w-4 accent-brand-berry"
                        />
                        Show Banner
                      </label>
                    </div>
                    <input
                      type="text"
                      value={settingsForm.promoBanner?.text || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          promoBanner: {
                            ...settingsForm.promoBanner,
                            text: e.target.value,
                          },
                        })
                      }
                      placeholder="Banner announcement text..."
                      className="input-bakery"
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-brand-choco-light">
                          Promo Code
                        </label>
                        <input
                          type="text"
                          value={settingsForm.promoBanner?.code || ''}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              promoBanner: {
                                ...settingsForm.promoBanner,
                                code: e.target.value.toUpperCase(),
                              },
                            })
                          }
                          className="input-bakery uppercase"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-brand-choco-light">
                          Discount %
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="75"
                          value={settingsForm.promoBanner?.discountPercent ?? 0}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              promoBanner: {
                                ...settingsForm.promoBanner,
                                discountPercent: Number(e.target.value),
                              },
                            })
                          }
                          className="input-bakery"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="grid gap-4 border-t border-brand-pink/15 pt-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-brand-choco-light">
                        Contact Phone
                      </label>
                      <input
                        type="text"
                        value={settingsForm.contactPhone || ''}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, contactPhone: e.target.value })
                        }
                        className="input-bakery"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-brand-choco-light">
                        Contact Email
                      </label>
                      <input
                        type="email"
                        value={settingsForm.contactEmail || ''}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, contactEmail: e.target.value })
                        }
                        className="input-bakery"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-brand-choco-light">
                        Kitchen Address
                      </label>
                      <input
                        type="text"
                        value={settingsForm.storeAddress || ''}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, storeAddress: e.target.value })
                        }
                        className="input-bakery"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-brand-choco-light">
                        Opening Hours
                      </label>
                      <input
                        type="text"
                        value={settingsForm.openingHours || ''}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, openingHours: e.target.value })
                        }
                        className="input-bakery"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="btn-primary w-full !px-8 sm:w-auto"
                  >
                    {savingSettings ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Store Settings
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      <ProductModal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        initialProduct={editingProduct}
        onSaved={loadAll}
      />
    </div>
  );
}
