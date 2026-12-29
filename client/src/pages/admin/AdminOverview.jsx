import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import {
  DollarSign,
  ShoppingBag,
  Users,
  TrendingUp,
  CakeSlice,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { formatCurrency, formatDateTime, getFallbackImage, handleImageError } from '../../lib/format';
import { OrderStatusBadge } from '../../components/StatusBadge';

export default function AdminOverview({
  isSuperAdmin,
  overview,
  analytics,
  currencySymbol = '৳',
  onNavigateTab,
}) {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isSuperAdmin && analytics ? (
          <>
            <StatCard
              icon={DollarSign}
              label="Total Revenue"
              value={formatCurrency(analytics.totalRevenue, currencySymbol)}
              sub={`Paid: ${formatCurrency(analytics.paidRevenue, currencySymbol)}`}
              accent="from-brand-berry to-brand-pink"
            />
            <StatCard
              icon={ShoppingBag}
              label="Total Orders"
              value={overview?.totalOrders ?? analytics.activeOrdersCount}
              sub={`Avg order: ${formatCurrency(analytics.avgOrderValue, currencySymbol)}`}
              accent="from-brand-pink to-[#F4A6BF]"
            />
            <StatCard
              icon={Users}
              label="Active Users"
              value={analytics.totalUsers}
              sub={`${analytics.customersCount} customers • ${analytics.adminsCount} staff`}
              accent="from-[#9C27B0] to-brand-pink"
            />
            <StatCard
              icon={TrendingUp}
              label="Pending / Baking"
              value={(overview?.pendingOrders || 0) + (overview?.bakingOrders || 0)}
              sub={`${overview?.pendingOrders || 0} pending • ${overview?.bakingOrders || 0} baking`}
              accent="from-amber-500 to-orange-400"
            />
          </>
        ) : (
          <>
            <StatCard
              icon={ShoppingBag}
              label="Total Orders"
              value={overview?.totalOrders ?? 0}
              sub={`${overview?.deliveredOrders ?? 0} delivered`}
              accent="from-brand-berry to-brand-pink"
            />
            <StatCard
              icon={Clock}
              label="Pending Orders"
              value={overview?.pendingOrders ?? 0}
              sub={`${overview?.bakingOrders ?? 0} currently baking`}
              accent="from-amber-500 to-orange-400"
            />
            <StatCard
              icon={CakeSlice}
              label="Bakery Items"
              value={overview?.totalProducts ?? 0}
              sub="Listed in shop menu"
              accent="from-brand-pink to-[#F4A6BF]"
            />
            <StatCard
              icon={AlertTriangle}
              label="Low Stock Alerts"
              value={overview?.lowStockCount ?? 0}
              sub="Items with ≤ 5 stock"
              accent="from-red-500 to-rose-400"
            />
          </>
        )}
      </div>

      {/* Super Admin Charts */}
      {isSuperAdmin && analytics && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-5 lg:col-span-8">
            <h3 className="font-display text-lg font-bold text-brand-choco">
              Revenue Trend (Last 14 Days)
            </h3>
            <p className="mb-4 text-xs text-brand-choco-muted">
              Daily sales excluding cancelled orders
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.revenueTrend || []}>
                  <defs>
                    <linearGradient id="nkdRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E57399" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#FFF5F7" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#FCE4EC" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#795548' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#795548' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      borderColor: '#F4A6BF',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [formatCurrency(val, currencySymbol), 'Revenue']}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#8E244D"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#nkdRevGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="min-w-0 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-5 lg:col-span-4">
            <h3 className="font-display text-lg font-bold text-brand-choco">
              Orders by Status
            </h3>
            <p className="mb-4 text-xs text-brand-choco-muted">
              Live kitchen pipeline snapshot
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.statusBreakdown || []} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#FCE4EC" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="status"
                    width={88}
                    tick={{ fontSize: 10, fill: '#3E2723' }}
                  />
                  <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                  <Bar dataKey="count" fill="#E57399" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Top Selling + Recent Orders / Low Stock */}
      <div className="grid gap-6 lg:grid-cols-12">
        {isSuperAdmin && analytics?.topSellingItems?.length > 0 && (
          <div className="min-w-0 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-5 lg:col-span-5">
            <h3 className="mb-4 font-display text-lg font-bold text-brand-choco">
              Top-Selling Bakery Items
            </h3>
            <ul className="space-y-3">
              {analytics.topSellingItems.map((item, idx) => (
                <li
                  key={item._id || idx}
                  className="flex items-center gap-3 rounded-2xl bg-brand-cream p-2.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-pink-soft text-xs font-bold text-brand-berry">
                    {idx + 1}
                  </span>
                  <img
                    key={item.image || item._id || idx}
                    src={item.image || getFallbackImage(item.name)}
                    alt={item.name}
                    onError={(e) => handleImageError(e, item.name)}
                    className="h-11 w-11 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-brand-choco">
                      {item.name}
                    </p>
                    <p className="text-xs text-brand-choco-muted">
                      {item.totalQty} sold
                    </p>
                  </div>
                  <span className="text-xs font-bold text-brand-berry">
                    {formatCurrency(item.revenue, currencySymbol)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div
          className={`min-w-0 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-5 ${
            isSuperAdmin && analytics?.topSellingItems?.length > 0
              ? 'lg:col-span-7'
              : 'lg:col-span-12'
          }`}
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-brand-choco">
              Recent Orders
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab?.('orders')}
              className="text-xs font-bold text-brand-berry hover:underline"
            >
              Manage All →
            </button>
          </div>

          {overview?.recentOrders?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead>
                  <tr className="border-b border-brand-pink/15 text-brand-choco-muted">
                    <th className="pb-2.5 font-bold uppercase tracking-wider">Order</th>
                    <th className="pb-2.5 font-bold uppercase tracking-wider">Customer</th>
                    <th className="pb-2.5 font-bold uppercase tracking-wider">Status</th>
                    <th className="pb-2.5 text-right font-bold uppercase tracking-wider">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-pink/10">
                  {overview.recentOrders.map((o) => (
                    <tr key={o._id} className="hover:bg-brand-cream/60">
                      <td className="py-3">
                        <p className="font-mono font-bold text-brand-choco">
                          {o.orderNumber}
                        </p>
                        <p className="text-[11px] text-brand-choco-muted">
                          {formatDateTime(o.createdAt)}
                        </p>
                      </td>
                      <td className="py-3 font-medium text-brand-choco">
                        {o.shippingAddress?.name || o.userId?.name || 'Customer'}
                      </td>
                      <td className="py-3">
                        <OrderStatusBadge status={o.orderStatus} />
                      </td>
                      <td className="py-3 text-right font-bold text-brand-berry">
                        {formatCurrency(o.totalAmount, currencySymbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-brand-choco-muted">
              No orders placed yet.
            </p>
          )}
        </div>
      </div>

      {/* Low Stock Alerts */}
      {overview?.lowStockProducts?.length > 0 && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="mb-3 flex items-center gap-2 text-amber-800">
            <CheckCircle2 className="h-5 w-5" />
            <h3 className="font-display text-base font-bold">
              Low Stock Kitchen Reminders ({overview.lowStockProducts.length})
            </h3>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {overview.lowStockProducts.map((p) => (
              <span
                key={p._id}
                className="rounded-full border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900"
              >
                {p.name}: <strong>{p.stock} left</strong>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="min-w-0 rounded-3xl border border-brand-pink/15 bg-white p-4 shadow-card sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-choco-muted">
          {label}
        </p>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} text-white shadow-sm`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 break-words font-display text-2xl font-bold text-brand-choco sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs text-brand-choco-muted">{sub}</p>
    </div>
  );
}
