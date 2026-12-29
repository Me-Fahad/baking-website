const Product = require('../models/Product');
const Order = require('../models/Order');
const SiteSettings = require('../models/SiteSettings');
const { ApiError } = require('../utils/helpers');

/**
 * Authoritatively computes order items, subtotal, discount, delivery fee,
 * and totalAmount from the database. Never trusts client-submitted prices.
 */
async function prepareOrderPayload({ items, shippingAddress, promoCode }) {
  const settings = await SiteSettings.getSingleton();

  if (!settings.isStoreOpen) {
    throw new ApiError(400, settings.closedMessage || 'Store is currently closed.');
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Your cart is empty.');
  }

  if (
    !shippingAddress ||
    !shippingAddress.name ||
    !shippingAddress.phone ||
    !shippingAddress.address ||
    !shippingAddress.city
  ) {
    throw new ApiError(
      400,
      'Please provide recipient name, phone, street address, and city.'
    );
  }

  const normalizedItems = [];
  let subtotal = 0;

  for (const rawItem of items) {
    const qty = parseInt(rawItem.qty, 10);
    if (!rawItem.productId || Number.isNaN(qty) || qty < 1) {
      throw new ApiError(400, 'Invalid cart item or quantity.');
    }

    const product = await Product.findById(rawItem.productId);
    if (!product) {
      throw new ApiError(404, 'One of the items in your cart is no longer available.');
    }

    if (product.stock < qty) {
      throw new ApiError(
        400,
        `Sorry, only ${product.stock} left in stock for "${product.name}".`
      );
    }

    const selectedWeightLabel = rawItem.weight || product.weightOptions?.[0]?.label || '1 lb';
    const matchedWeight = (product.weightOptions || []).find(
      (opt) => opt.label === selectedWeightLabel
    );
    const weightDelta = matchedWeight ? Number(matchedWeight.priceAdjustment) || 0 : 0;

    const effectiveBase =
      product.discountPrice !== null && product.discountPrice !== undefined
        ? product.discountPrice
        : product.price;
    const unitPrice = Math.max(0, effectiveBase + weightDelta);
    subtotal += unitPrice * qty;

    normalizedItems.push({
      productId: product._id,
      name: product.name,
      price: unitPrice,
      qty,
      weight: matchedWeight ? matchedWeight.label : selectedWeightLabel,
      flavor:
        rawItem.flavor ||
        (product.flavorOptions && product.flavorOptions[0]) ||
        'Classic',
      image: (product.images && product.images[0]) || '',
    });
  }

  // Promo code calculation
  let discountAmount = 0;
  let appliedPromoCode = '';
  const cleanCode = String(promoCode || '').trim().toUpperCase();
  if (
    cleanCode &&
    settings.promoBanner?.enabled &&
    settings.promoBanner?.code &&
    cleanCode === settings.promoBanner.code.toUpperCase() &&
    settings.promoBanner.discountPercent > 0
  ) {
    discountAmount = Math.round((subtotal * settings.promoBanner.discountPercent) / 100);
    appliedPromoCode = cleanCode;
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);

  // Delivery fee calculation (Chattogram inside city vs outside)
  const isInsideChattogram = String(shippingAddress.city || '')
    .trim()
    .toLowerCase()
    .includes('chattogram') ||
    String(shippingAddress.city || '')
      .trim()
      .toLowerCase()
      .includes('chittagong');

  let deliveryFee = isInsideChattogram
    ? settings.deliveryChargeInsideCity
    : settings.deliveryChargeOutsideCity;

  if (
    settings.freeDeliveryThreshold > 0 &&
    discountedSubtotal >= settings.freeDeliveryThreshold
  ) {
    deliveryFee = 0;
  }

  const totalAmount = Math.max(0, discountedSubtotal + deliveryFee);

  return {
    normalizedItems,
    shippingAddress: {
      name: String(shippingAddress.name).trim(),
      phone: String(shippingAddress.phone).trim(),
      address: String(shippingAddress.address).trim(),
      area: String(shippingAddress.area || '').trim(),
      city: String(shippingAddress.city).trim(),
      note: String(shippingAddress.note || '').trim(),
    },
    subtotal,
    discountAmount,
    promoCode: appliedPromoCode,
    deliveryFee,
    totalAmount,
  };
}

async function decrementInventoryForOrder(items) {
  for (const item of items) {
    await Product.findByIdAndUpdate(item.productId, {
      $inc: { stock: -item.qty, soldCount: item.qty },
    });
  }
}

async function restoreInventoryForOrder(items) {
  for (const item of items) {
    await Product.findByIdAndUpdate(item.productId, {
      $inc: { stock: item.qty, soldCount: -item.qty },
    });
  }
}

module.exports = {
  prepareOrderPayload,
  decrementInventoryForOrder,
  restoreInventoryForOrder,
  Order,
};
