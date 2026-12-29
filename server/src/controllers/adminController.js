const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { asyncHandler, ApiError } = require('../utils/helpers');

// Admin & Super Admin: operational overview stats
const getAdminOverview = asyncHandler(async (req, res) => {
  const [
    totalOrders,
    pendingOrders,
    bakingOrders,
    outForDeliveryOrders,
    deliveredOrders,
    totalProducts,
    lowStockProducts,
    recentOrders,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: 'Pending' }),
    Order.countDocuments({ orderStatus: 'Baking' }),
    Order.countDocuments({ orderStatus: 'Out for Delivery' }),
    Order.countDocuments({ orderStatus: 'Delivered' }),
    Product.countDocuments(),
    Product.find({ stock: { $lte: 5 } })
      .select('name category stock price images')
      .sort({ stock: 1 })
      .limit(8)
      .lean(),
    Order.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  res.json({
    success: true,
    overview: {
      totalOrders,
      pendingOrders,
      bakingOrders,
      outForDeliveryOrders,
      deliveredOrders,
      totalProducts,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      recentOrders,
    },
  });
});

// Super Admin only: Full financial & store analytics
const getStoreAnalytics = asyncHandler(async (req, res) => {
  const nonCancelledMatch = { orderStatus: { $ne: 'Cancelled' } };

  const [
    revenueAgg,
    statusBreakdown,
    topSellingItems,
    totalUsers,
    customersCount,
    adminsCount,
    activeBuyersAgg,
    recentRevenueAgg,
    paymentMethodAgg,
  ] = await Promise.all([
    Order.aggregate([
      { $match: nonCancelledMatch },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          paidRevenue: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$totalAmount', 0] },
          },
          totalOrders: { $sum: 1 },
          avgOrderValue: { $avg: '$totalAmount' },
        },
      },
    ]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: nonCancelledMatch },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.name' },
          image: { $first: '$items.image' },
          totalQty: { $sum: '$items.qty' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } },
        },
      },
      { $sort: { totalQty: -1 } },
      { $limit: 6 },
    ]),
    User.countDocuments(),
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: { $in: ['admin', 'superadmin'] } }),
    Order.distinct('userId'),
    Order.aggregate([
      {
        $match: {
          ...nonCancelledMatch,
          createdAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: nonCancelledMatch },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),
  ]);

  const rev = revenueAgg[0] || {
    totalRevenue: 0,
    paidRevenue: 0,
    totalOrders: 0,
    avgOrderValue: 0,
  };

  // Fill last 14 days continuously for smooth charting
  const revMap = new Map(recentRevenueAgg.map((d) => [d._id, d]));
  const revenueTrend = [];
  for (let i = 13; i >= 0; i -= 1) {
    const dt = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = dt.toISOString().slice(0, 10);
    const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const row = revMap.get(key);
    revenueTrend.push({
      date: key,
      label,
      revenue: row ? Math.round(row.revenue) : 0,
      orders: row ? row.orders : 0,
    });
  }

  // Fallback top items from Product.soldCount if order history is sparse
  let topItems = topSellingItems;
  if (topItems.length === 0) {
    const products = await Product.find()
      .sort({ soldCount: -1 })
      .limit(6)
      .select('name images soldCount price')
      .lean();
    topItems = products.map((p) => ({
      _id: p._id,
      name: p.name,
      image: p.images?.[0] || '',
      totalQty: p.soldCount || 0,
      revenue: (p.soldCount || 0) * p.price,
    }));
  }

  res.json({
    success: true,
    analytics: {
      totalRevenue: Math.round(rev.totalRevenue),
      paidRevenue: Math.round(rev.paidRevenue),
      activeOrdersCount: rev.totalOrders,
      avgOrderValue: Math.round(rev.avgOrderValue || 0),
      totalUsers,
      activeUsers: Math.max(activeBuyersAgg.length, customersCount),
      customersCount,
      adminsCount,
      statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
      paymentBreakdown: paymentMethodAgg.map((p) => ({
        method: p._id,
        count: p.count,
        revenue: Math.round(p.revenue),
      })),
      topSellingItems: topItems,
      revenueTrend,
    },
  });
});

// Super Admin only: list all users
const getAllUsers = asyncHandler(async (req, res) => {
  const { search = '', role = '' } = req.query;
  const filter = {};
  if (role && role !== 'All') filter.role = role;
  if (search && String(search).trim()) {
    const escaped = String(search)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const [users, orderStats] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).lean(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: '$userId',
          orderCount: { $sum: 1 },
          totalSpent: { $sum: '$totalAmount' },
        },
      },
    ]),
  ]);

  const statsMap = new Map(orderStats.map((s) => [s._id.toString(), s]));
  const enriched = users.map((u) => {
    const stat = statsMap.get(u._id.toString());
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      address: u.address,
      city: u.city,
      role: u.role,
      createdAt: u.createdAt,
      orderCount: stat ? stat.orderCount : 0,
      totalSpent: stat ? Math.round(stat.totalSpent) : 0,
    };
  });

  res.json({ success: true, users: enriched });
});

// Super Admin only: promote user -> admin or demote admin -> user
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    throw new ApiError(400, 'Role can only be changed between "user" and "admin".');
  }

  const target = await User.findById(req.params.id);
  if (!target) {
    throw new ApiError(404, 'User not found.');
  }

  if (target._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot change your own role.');
  }

  if (target.role === 'superadmin') {
    throw new ApiError(400, 'Super Admin role cannot be modified through this action.');
  }

  target.role = role;
  await target.save();

  res.json({
    success: true,
    message: `${target.name} is now ${role === 'admin' ? 'an Admin' : 'a Customer'}.`,
    user: target.toSafeObject(),
  });
});

// Super Admin only: delete user account
const deleteUser = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) {
    throw new ApiError(404, 'User not found.');
  }

  if (target._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot delete your own account.');
  }

  if (target.role === 'superadmin') {
    const superAdminCount = await User.countDocuments({ role: 'superadmin' });
    if (superAdminCount <= 1) {
      throw new ApiError(400, 'Cannot delete the last Super Admin account.');
    }
  }

  await target.deleteOne();

  res.json({
    success: true,
    message: `Account "${target.email}" has been deleted.`,
  });
});

module.exports = {
  getAdminOverview,
  getStoreAnalytics,
  getAllUsers,
  updateUserRole,
  deleteUser,
};
