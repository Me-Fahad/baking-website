const Order = require('../models/Order');
const {
  asyncHandler,
  ApiError,
  generateOrderNumber,
} = require('../utils/helpers');
const {
  prepareOrderPayload,
  decrementInventoryForOrder,
  restoreInventoryForOrder,
} = require('../utils/orderService');

// Create COD, bKash, or Nagad order
const createOrder = asyncHandler(async (req, res) => {
  const {
    items,
    shippingAddress,
    paymentMethod = 'cod',
    paymentDetails = {},
    promoCode = '',
  } = req.body;

  const normalizedMethod = String(paymentMethod || 'cod').trim().toLowerCase();

  if (normalizedMethod === 'online' || normalizedMethod === 'sslcommerz') {
    throw new ApiError(
      400,
      'Online gateway payments must be initiated through /api/payments/sslcommerz/init'
    );
  }

  const isDirectMobilePay =
    normalizedMethod === 'bkash' || normalizedMethod === 'nagad';

  if (!isDirectMobilePay && normalizedMethod !== 'cod') {
    throw new ApiError(400, `Unsupported payment method: ${paymentMethod}`);
  }

  let savedPaymentDetails = {
    senderNumber: '',
    transactionId: '',
    verified: false,
  };
  let topLevelTransactionId = null;
  let initialPaymentStatus = 'Pending';
  let finalPaymentMethod = 'COD';
  let initialNote = 'Order placed with Cash on Delivery.';

  if (isDirectMobilePay) {
    const cleanSender = String(paymentDetails?.senderNumber || '').trim();
    const cleanTrxId = String(paymentDetails?.transactionId || '')
      .trim()
      .toUpperCase();
    const label = normalizedMethod === 'bkash' ? 'bKash' : 'Nagad';

    if (!cleanSender) {
      throw new ApiError(
        400,
        `Please provide your ${label} sender phone number.`
      );
    }
    if (!cleanTrxId) {
      throw new ApiError(
        400,
        `Please provide the ${label} Transaction ID (TrxID).`
      );
    }

    savedPaymentDetails = {
      senderNumber: cleanSender,
      transactionId: cleanTrxId,
      verified: false,
    };
    topLevelTransactionId = cleanTrxId;
    initialPaymentStatus = 'pending_verification';
    finalPaymentMethod = normalizedMethod;
    initialNote = `Order placed via ${label} (Sender: ${cleanSender}, TrxID: ${cleanTrxId}). Awaiting verification.`;
  }

  const orderData = await prepareOrderPayload({ items, shippingAddress, promoCode });

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    userId: req.user._id,
    items: orderData.normalizedItems,
    shippingAddress: orderData.shippingAddress,
    paymentMethod: finalPaymentMethod,
    paymentStatus: initialPaymentStatus,
    transactionId: topLevelTransactionId,
    paymentDetails: savedPaymentDetails,
    orderStatus: 'Pending',
    subtotal: orderData.subtotal,
    discountAmount: orderData.discountAmount,
    promoCode: orderData.promoCode,
    deliveryFee: orderData.deliveryFee,
    totalAmount: orderData.totalAmount,
    statusHistory: [
      {
        status: 'Pending',
        note: initialNote,
        changedBy: req.user._id,
      },
    ],
  });

  await decrementInventoryForOrder(orderData.normalizedItems);

  res.status(201).json({
    success: true,
    message: `Order ${order.orderNumber} placed successfully!`,
    order,
  });
});

// Customer: view own orders
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, orders });
});

// Customer (owner) or Admin: view single order
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('userId', 'name email phone role')
    .lean();

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const ownerId = order.userId?._id?.toString() || order.userId?.toString();
  const isOwner = ownerId === req.user._id.toString();
  const isPrivileged = req.user.role === 'admin' || req.user.role === 'superadmin';

  if (!isOwner && !isPrivileged) {
    throw new ApiError(403, 'You do not have permission to view this order.');
  }

  res.json({ success: true, order });
});

// Customer: cancel own pending order
const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (order.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only cancel your own orders.');
  }

  if (order.orderStatus !== 'Pending') {
    throw new ApiError(
      400,
      `Orders already "${order.orderStatus}" cannot be cancelled online. Please call our bakery.`
    );
  }

  order.orderStatus = 'Cancelled';
  order.statusHistory.push({
    status: 'Cancelled',
    note: req.body?.reason || 'Cancelled by customer.',
    changedBy: req.user._id,
  });
  await order.save();

  await restoreInventoryForOrder(order.items);

  res.json({
    success: true,
    message: `Order ${order.orderNumber} cancelled.`,
    order,
  });
});

// Admin / Super Admin: list all orders
const getAllOrders = asyncHandler(async (req, res) => {
  const { status = '', paymentStatus = '', search = '', page = 1, limit = 50 } = req.query;

  const filter = {};
  if (status && status !== 'All') filter.orderStatus = status;
  if (paymentStatus && paymentStatus !== 'All') filter.paymentStatus = paymentStatus;

  if (search && String(search).trim()) {
    const escaped = String(search)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { orderNumber: regex },
      { transactionId: regex },
      { 'paymentDetails.transactionId': regex },
      { 'paymentDetails.senderNumber': regex },
      { 'shippingAddress.name': regex },
      { 'shippingAddress.phone': regex },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// Admin / Super Admin: update order status
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, paymentStatus, note = '' } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (orderStatus && !Order.ORDER_STATUSES.includes(orderStatus)) {
    throw new ApiError(400, `Invalid order status: ${orderStatus}`);
  }

  const prevStatus = order.orderStatus;

  if (orderStatus && orderStatus !== prevStatus) {
    // Restore stock when transitioning into Cancelled; re-decrement if reopened
    if (orderStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
      await restoreInventoryForOrder(order.items);
    } else if (prevStatus === 'Cancelled' && orderStatus !== 'Cancelled') {
      await decrementInventoryForOrder(order.items);
    }

    order.orderStatus = orderStatus;
    order.statusHistory.push({
      status: orderStatus,
      note: note || `Status updated to ${orderStatus} by ${req.user.name}.`,
      changedBy: req.user._id,
    });

    // Mark COD orders as Paid automatically when delivered
    if (
      String(order.paymentMethod).toLowerCase() === 'cod' &&
      orderStatus === 'Delivered'
    ) {
      order.paymentStatus = 'Paid';
      if (!order.gatewayMeta) order.gatewayMeta = {};
      order.gatewayMeta.paidAt = new Date();
    }
  }

  if (paymentStatus && Order.PAYMENT_STATUSES.includes(paymentStatus)) {
    order.paymentStatus = paymentStatus;
    if (paymentStatus === 'Paid' || paymentStatus === 'paid') {
      if (!order.paymentDetails) order.paymentDetails = {};
      order.paymentDetails.verified = true;
      if (!order.gatewayMeta) order.gatewayMeta = {};
      order.gatewayMeta.paidAt = order.gatewayMeta.paidAt || new Date();
    }
  }

  await order.save();

  res.json({
    success: true,
    message: `Order ${order.orderNumber} updated to ${order.orderStatus}.`,
    order,
  });
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getAllOrders,
  updateOrderStatus,
};
