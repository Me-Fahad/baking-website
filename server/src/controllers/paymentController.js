const mongoose = require('mongoose');
const axios = require('axios');
const Order = require('../models/Order');
const Product = require('../models/Product');
const {
  asyncHandler,
  ApiError,
  generateOrderNumber,
  generateTransactionId,
} = require('../utils/helpers');
const {
  prepareOrderPayload,
  decrementInventoryForOrder,
  restoreInventoryForOrder,
} = require('../utils/orderService');

/**
 * Payment gateway configuration helper.
 * Swap between SSLCommerz Sandbox, SSLCommerz Live, or Stripe cleanly via .env.
 */
function getGatewayConfig() {
  const provider = (process.env.PAYMENT_PROVIDER || 'sslcommerz').toLowerCase();
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === 'true';
  const storeId = process.env.SSLCOMMERZ_STORE_ID || '';
  const storePass = process.env.SSLCOMMERZ_STORE_PASS || '';
  const hasSSLCredentials = Boolean(storeId && storePass);
  const allowSimulation =
    process.env.ALLOW_PAYMENT_SIMULATION === 'true' && !isLive;

  const baseApi = isLive
    ? 'https://securepay.sslcommerz.com'
    : 'https://sandbox.sslcommerz.com';

  return {
    provider,
    isLive,
    storeId,
    storePass,
    hasSSLCredentials,
    allowSimulation,
    initUrl: `${baseApi}/gwprocess/v4/api.php`,
    validationUrl: `${baseApi}/validator/api/validationserverAPI.php`,
  };
}

function getAllowedOrigins() {
  const raw = process.env.CLIENT_URL || 'http://localhost:5174,http://localhost:5173';
  return raw
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

function isAllowedClientUrl(candidate) {
  if (!candidate || typeof candidate !== 'string') return false;
  const clean = candidate.trim().replace(/\/$/, '');
  if (getAllowedOrigins().includes(clean)) return true;
  if (
    process.env.NODE_ENV !== 'production' &&
    (clean.startsWith('http://localhost:') || clean.startsWith('http://127.0.0.1:'))
  ) {
    return true;
  }
  return false;
}

function getClientUrl(req) {
  const reqOrigin = req?.headers?.origin;
  if (isAllowedClientUrl(reqOrigin)) {
    return reqOrigin.trim().replace(/\/$/, '');
  }
  return getAllowedOrigins()[0] || 'http://localhost:5174';
}

function resolveCallbackClientUrl(req, order, fallbackValue) {
  if (isAllowedClientUrl(order?.gatewayMeta?.returnUrl)) {
    return order.gatewayMeta.returnUrl.trim().replace(/\/$/, '');
  }
  if (isAllowedClientUrl(fallbackValue)) {
    return fallbackValue.trim().replace(/\/$/, '');
  }
  return getClientUrl(req);
}

function getServerUrl(req) {
  if (process.env.SERVER_URL) {
    return process.env.SERVER_URL.trim().replace(/\/$/, '');
  }
  return `${req.protocol}://${req.get('host')}`;
}

async function createSSLCommerzSession(order, user, req) {
  const cfg = getGatewayConfig();
  const serverUrl = getServerUrl(req);
  const clientUrl = getClientUrl(req);

  // If sandbox credentials are missing & dev simulation is enabled, redirect
  // to our in-app SSLCommerz Sandbox Simulator page so end-to-end flows are testable.
  if (!cfg.hasSSLCredentials) {
    if (cfg.allowSimulation) {
      return {
        mode: 'simulation',
        gatewayUrl: `${clientUrl}/payment/sandbox?orderId=${order._id}&tranId=${encodeURIComponent(
          order.transactionId
        )}&amount=${order.totalAmount}`,
      };
    }
    throw new ApiError(
      503,
      'SSLCommerz credentials are not configured. Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASS in server/.env (or enable ALLOW_PAYMENT_SIMULATION=true for local sandbox testing).'
    );
  }

  const payload = new URLSearchParams({
    store_id: cfg.storeId,
    store_passwd: cfg.storePass,
    total_amount: String(order.totalAmount.toFixed(2)),
    currency: 'BDT',
    tran_id: order.transactionId,
    success_url: `${serverUrl}/api/payments/sslcommerz/success`,
    fail_url: `${serverUrl}/api/payments/sslcommerz/fail`,
    cancel_url: `${serverUrl}/api/payments/sslcommerz/cancel`,
    ipn_url: `${serverUrl}/api/payments/sslcommerz/ipn`,
    shipping_method: 'Courier',
    product_name: order.items.map((i) => `${i.name} x${i.qty}`).join(', ').slice(0, 250),
    product_category: 'Bakery',
    product_profile: 'physical-goods',
    cus_name: order.shippingAddress.name,
    cus_email: user.email || 'customer@nayemskitchendiary.com',
    cus_add1: order.shippingAddress.address,
    cus_add2: order.shippingAddress.area || 'N/A',
    cus_city: order.shippingAddress.city || 'Chattogram',
    cus_state: order.shippingAddress.city || 'Chattogram',
    cus_postcode: '4000',
    cus_country: 'Bangladesh',
    cus_phone: order.shippingAddress.phone,
    ship_name: order.shippingAddress.name,
    ship_add1: order.shippingAddress.address,
    ship_add2: order.shippingAddress.area || 'N/A',
    ship_city: order.shippingAddress.city || 'Chattogram',
    ship_state: order.shippingAddress.city || 'Chattogram',
    ship_postcode: '4000',
    ship_country: 'Bangladesh',
    value_a: order._id.toString(),
    value_b: clientUrl,
  });

  const response = await axios.post(cfg.initUrl, payload.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 15000,
  });

  if (response.data?.status !== 'SUCCESS' || !response.data?.GatewayPageURL) {
    throw new ApiError(
      502,
      response.data?.failedreason || 'Could not initiate SSLCommerz payment session.'
    );
  }

  return {
    mode: cfg.isLive ? 'live' : 'sandbox',
    gatewayUrl: response.data.GatewayPageURL,
    sessionKey: response.data.sessionkey || null,
  };
}

async function verifySSLCommerzTransaction(valId, expectedOrder) {
  const cfg = getGatewayConfig();
  if (!cfg.hasSSLCredentials || !valId) {
    return { valid: false, reason: 'Missing validation credentials or val_id' };
  }

  const response = await axios.get(cfg.validationUrl, {
    params: {
      val_id: valId,
      store_id: cfg.storeId,
      store_passwd: cfg.storePass,
      format: 'json',
    },
    timeout: 15000,
  });

  const data = response.data || {};
  const statusOk = data.status === 'VALID' || data.status === 'VALIDATED';
  const tranMatches = data.tran_id === expectedOrder.transactionId;
  const amountMatches =
    Math.abs(Number(data.amount || 0) - Number(expectedOrder.totalAmount)) < 1;

  return {
    valid: statusOk && tranMatches && amountMatches,
    data,
    reason: !statusOk
      ? `Gateway returned status ${data.status}`
      : !tranMatches
      ? 'Transaction ID mismatch'
      : !amountMatches
      ? 'Payment amount mismatch'
      : null,
  };
}

// Public: expose payment gateway status to checkout UI
const getPaymentConfig = asyncHandler(async (req, res) => {
  const cfg = getGatewayConfig();
  res.json({
    success: true,
    provider: cfg.provider,
    sslcommerz: {
      enabled: cfg.hasSSLCredentials || cfg.allowSimulation,
      mode: cfg.hasSSLCredentials
        ? cfg.isLive
          ? 'live'
          : 'sandbox'
        : cfg.allowSimulation
        ? 'simulation'
        : 'unconfigured',
      channels: ['bKash', 'Nagad', 'Rocket', 'Visa / Mastercard'],
    },
    cod: {
      enabled: true,
    },
  });
});

// Authenticated: initiate online checkout order via SSLCommerz (or Stripe hook)
const initiateSSLCommerz = asyncHandler(async (req, res) => {
  const { items, shippingAddress, promoCode = '' } = req.body;
  const cfg = getGatewayConfig();

  if (cfg.provider === 'stripe') {
    throw new ApiError(
      501,
      'Stripe adapter selected via PAYMENT_PROVIDER=stripe. Wire stripe.checkout.sessions.create here using process.env.STRIPE_SECRET_KEY.'
    );
  }

  const orderData = await prepareOrderPayload({ items, shippingAddress, promoCode });
  const transactionId = generateTransactionId('NKD');

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    userId: req.user._id,
    items: orderData.normalizedItems,
    shippingAddress: orderData.shippingAddress,
    paymentMethod: 'Online',
    paymentStatus: 'Pending',
    transactionId,
    gatewayMeta: {
      provider: cfg.hasSSLCredentials ? 'sslcommerz' : 'sslcommerz-simulation',
      returnUrl: getClientUrl(req),
    },
    orderStatus: 'Pending',
    subtotal: orderData.subtotal,
    discountAmount: orderData.discountAmount,
    promoCode: orderData.promoCode,
    deliveryFee: orderData.deliveryFee,
    totalAmount: orderData.totalAmount,
    statusHistory: [
      {
        status: 'Pending',
        note: 'Order created; awaiting online payment confirmation.',
        changedBy: req.user._id,
      },
    ],
  });

  await decrementInventoryForOrder(orderData.normalizedItems);

  try {
    const session = await createSSLCommerzSession(order, req.user, req);
    res.status(201).json({
      success: true,
      mode: session.mode,
      gatewayUrl: session.gatewayUrl,
      orderId: order._id,
      orderNumber: order.orderNumber,
      transactionId: order.transactionId,
    });
  } catch (err) {
    order.paymentStatus = 'Failed';
    order.orderStatus = 'Cancelled';
    order.statusHistory.push({
      status: 'Cancelled',
      note: 'Payment session initialization failed.',
      changedBy: req.user._id,
    });
    await order.save();
    await restoreInventoryForOrder(order.items);
    throw err;
  }
});

// Retry online payment for an existing unpaid/failed order
const retryOnlinePayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }
  if (order.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to pay for this order.');
  }
  if (order.paymentStatus === 'Paid') {
    throw new ApiError(400, 'This order is already paid.');
  }

  order.paymentMethod = 'Online';
  order.paymentStatus = 'Pending';
  order.transactionId = generateTransactionId('NKD');
  if (!order.gatewayMeta) order.gatewayMeta = {};
  order.gatewayMeta.returnUrl = getClientUrl(req);
  order.gatewayMeta.provider = getGatewayConfig().hasSSLCredentials
    ? 'sslcommerz'
    : 'sslcommerz-simulation';

  if (order.orderStatus === 'Cancelled') {
    for (const item of order.items) {
      const product = await Product.findById(item.productId).select('name stock');
      if (!product) {
        throw new ApiError(404, `"${item.name}" is no longer available.`);
      }
      if (product.stock < item.qty) {
        throw new ApiError(
          400,
          `Sorry, only ${product.stock} left in stock for "${product.name}".`
        );
      }
    }
    order.orderStatus = 'Pending';
    order.statusHistory.push({
      status: 'Pending',
      note: 'Order reopened for online payment retry.',
      changedBy: req.user._id,
    });
    await decrementInventoryForOrder(order.items);
  }
  await order.save();

  const session = await createSSLCommerzSession(order, req.user, req);
  res.json({
    success: true,
    mode: session.mode,
    gatewayUrl: session.gatewayUrl,
    orderId: order._id,
    transactionId: order.transactionId,
  });
});

// Dev-only sandbox simulator confirmation endpoint
const simulatePaymentResult = asyncHandler(async (req, res) => {
  const cfg = getGatewayConfig();
  if (!cfg.allowSimulation || cfg.hasSSLCredentials) {
    throw new ApiError(
      403,
      'Payment simulation is disabled when live or real SSLCommerz credentials are active.'
    );
  }

  const { orderId, outcome = 'success', channel = 'bKash (Sandbox)' } = req.body;
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, 'A valid orderId is required.');
  }
  if (!['success', 'failed', 'cancelled'].includes(outcome)) {
    throw new ApiError(400, 'Outcome must be success, failed, or cancelled.');
  }

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to update this order.');
  }

  if (order.paymentStatus === 'Paid') {
    if (outcome === 'success') {
      return res.json({
        success: true,
        alreadyPaid: true,
        status: 'success',
        orderId: order._id,
        orderNumber: order.orderNumber,
        transactionId: order.transactionId,
        paymentStatus: order.paymentStatus,
      });
    }
    throw new ApiError(
      400,
      'This order is already paid and cannot be marked failed or cancelled from the simulator.'
    );
  }

  if (order.orderStatus === 'Cancelled') {
    throw new ApiError(
      400,
      'This order has been cancelled. Use "Pay Now" in your Order History to reopen and pay.'
    );
  }

  if (outcome === 'success') {
    order.paymentStatus = 'Paid';
    order.gatewayMeta = {
      provider: 'sslcommerz-simulation',
      valId: `SIM_VAL_${Date.now()}`,
      bankTranId: `SIM_TX_${Math.floor(Math.random() * 1e8)}`,
      cardType: channel,
      returnUrl: order.gatewayMeta?.returnUrl || getClientUrl(req),
      paidAt: new Date(),
    };
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Online payment confirmed via ${channel}.`,
      changedBy: req.user._id,
    });
  } else {
    order.paymentStatus = 'Failed';
    order.statusHistory.push({
      status: order.orderStatus,
      note:
        outcome === 'cancelled'
          ? 'Customer cancelled payment.'
          : 'Simulated payment failed.',
      changedBy: req.user._id,
    });
  }

  await order.save();

  res.json({
    success: true,
    status: outcome,
    orderId: order._id,
    orderNumber: order.orderNumber,
    transactionId: order.transactionId,
    paymentStatus: order.paymentStatus,
  });
});

// SSLCommerz Success callback
const handleSSLSuccess = asyncHandler(async (req, res) => {
  const payload = { ...req.query, ...req.body };
  const tranId = payload.tran_id;
  const valId = payload.val_id;

  const order = await Order.findOne({ transactionId: tranId });
  const clientUrl = resolveCallbackClientUrl(req, order, payload.value_b);
  if (!order) {
    return res.redirect(`${clientUrl}/payment/result?status=failed&reason=order_not_found`);
  }

  if (order.paymentStatus === 'Paid') {
    return res.redirect(
      `${clientUrl}/payment/result?status=success&orderId=${order._id}&tranId=${encodeURIComponent(tranId)}`
    );
  }

  const verification = await verifySSLCommerzTransaction(valId, order);
  if (verification.valid) {
    order.paymentStatus = 'Paid';
    order.gatewayMeta = {
      provider: 'sslcommerz',
      valId,
      bankTranId: verification.data.bank_tran_id || payload.bank_tran_id || null,
      cardType: verification.data.card_type || payload.card_type || 'SSLCommerz',
      returnUrl: order.gatewayMeta?.returnUrl || clientUrl,
      paidAt: new Date(),
    };
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Payment verified via SSLCommerz (${order.gatewayMeta.cardType}).`,
    });
    await order.save();

    return res.redirect(
      `${clientUrl}/payment/result?status=success&orderId=${order._id}&tranId=${encodeURIComponent(tranId)}`
    );
  }

  order.paymentStatus = 'Failed';
  order.statusHistory.push({
    status: order.orderStatus,
    note: `SSLCommerz verification failed: ${verification.reason}`,
  });
  await order.save();

  return res.redirect(
    `${clientUrl}/payment/result?status=failed&orderId=${order._id}&tranId=${encodeURIComponent(
      tranId
    )}&reason=verification_failed`
  );
});

// SSLCommerz Fail callback
const handleSSLFail = asyncHandler(async (req, res) => {
  const payload = { ...req.query, ...req.body };
  const tranId = payload.tran_id;

  const order = tranId ? await Order.findOne({ transactionId: tranId }) : null;
  const clientUrl = resolveCallbackClientUrl(req, order, payload.value_b);
  if (order && order.paymentStatus !== 'Paid') {
    order.paymentStatus = 'Failed';
    order.statusHistory.push({
      status: order.orderStatus,
      note: 'Online payment failed at SSLCommerz gateway.',
    });
    await order.save();
  }

  return res.redirect(
    `${clientUrl}/payment/result?status=failed&orderId=${order?._id || ''}&tranId=${encodeURIComponent(
      tranId || ''
    )}`
  );
});

// SSLCommerz Cancel callback
const handleSSLCancel = asyncHandler(async (req, res) => {
  const payload = { ...req.query, ...req.body };
  const tranId = payload.tran_id;

  const order = tranId ? await Order.findOne({ transactionId: tranId }) : null;
  const clientUrl = resolveCallbackClientUrl(req, order, payload.value_b);
  if (order && order.paymentStatus !== 'Paid') {
    order.paymentStatus = 'Failed';
    order.statusHistory.push({
      status: order.orderStatus,
      note: 'Online payment cancelled by customer at SSLCommerz.',
    });
    await order.save();
  }

  return res.redirect(
    `${clientUrl}/payment/result?status=cancelled&orderId=${order?._id || ''}&tranId=${encodeURIComponent(
      tranId || ''
    )}`
  );
});

// SSLCommerz Server-to-Server IPN listener
const handleSSLIPN = asyncHandler(async (req, res) => {
  const { tran_id: tranId, val_id: valId, status } = req.body || {};
  if (!tranId) return res.status(400).json({ message: 'tran_id required' });

  const order = await Order.findOne({ transactionId: tranId });
  if (!order) return res.status(404).json({ message: 'Order not found' });

  if (order.paymentStatus === 'Paid') {
    return res.json({ received: true, alreadyPaid: true });
  }

  if (status === 'VALID' || status === 'VALIDATED') {
    const verification = await verifySSLCommerzTransaction(valId, order);
    if (verification.valid) {
      order.paymentStatus = 'Paid';
      order.gatewayMeta = {
        provider: 'sslcommerz',
        valId,
        bankTranId: verification.data.bank_tran_id || null,
        cardType: verification.data.card_type || 'SSLCommerz',
        returnUrl: order.gatewayMeta?.returnUrl || null,
        paidAt: new Date(),
      };
      order.statusHistory.push({
        status: order.orderStatus,
        note: 'IPN payment confirmation verified.',
      });
      await order.save();
    }
  } else if (status === 'FAILED' || status === 'CANCELLED') {
    order.paymentStatus = 'Failed';
    await order.save();
  }

  res.json({ received: true });
});

module.exports = {
  getPaymentConfig,
  initiateSSLCommerz,
  retryOnlinePayment,
  simulatePaymentResult,
  handleSSLSuccess,
  handleSSLFail,
  handleSSLCancel,
  handleSSLIPN,
};
