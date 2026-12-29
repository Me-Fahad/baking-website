const SiteSettings = require('../models/SiteSettings');
const { asyncHandler } = require('../utils/helpers');

const getSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.getSingleton();
  res.json({ success: true, settings });
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.getSingleton();
  const {
    storeName,
    tagline,
    isStoreOpen,
    closedMessage,
    deliveryChargeInsideCity,
    deliveryChargeOutsideCity,
    freeDeliveryThreshold,
    promoBanner,
    contactPhone,
    contactEmail,
    storeAddress,
    openingHours,
  } = req.body;

  if (storeName !== undefined) settings.storeName = String(storeName).trim();
  if (tagline !== undefined) settings.tagline = String(tagline).trim();
  if (isStoreOpen !== undefined) settings.isStoreOpen = Boolean(isStoreOpen);
  if (closedMessage !== undefined) settings.closedMessage = String(closedMessage).trim();
  if (deliveryChargeInsideCity !== undefined) {
    settings.deliveryChargeInsideCity = Math.max(0, Number(deliveryChargeInsideCity) || 0);
  }
  if (deliveryChargeOutsideCity !== undefined) {
    settings.deliveryChargeOutsideCity = Math.max(0, Number(deliveryChargeOutsideCity) || 0);
  }
  if (freeDeliveryThreshold !== undefined) {
    settings.freeDeliveryThreshold = Math.max(0, Number(freeDeliveryThreshold) || 0);
  }
  if (promoBanner && typeof promoBanner === 'object') {
    settings.promoBanner = {
      enabled: promoBanner.enabled !== undefined ? Boolean(promoBanner.enabled) : settings.promoBanner.enabled,
      text: promoBanner.text !== undefined ? String(promoBanner.text).trim() : settings.promoBanner.text,
      code:
        promoBanner.code !== undefined
          ? String(promoBanner.code).trim().toUpperCase()
          : settings.promoBanner.code,
      discountPercent:
        promoBanner.discountPercent !== undefined
          ? Math.min(75, Math.max(0, Number(promoBanner.discountPercent) || 0))
          : settings.promoBanner.discountPercent,
    };
  }
  if (contactPhone !== undefined) settings.contactPhone = String(contactPhone).trim();
  if (contactEmail !== undefined) settings.contactEmail = String(contactEmail).trim();
  if (storeAddress !== undefined) settings.storeAddress = String(storeAddress).trim();
  if (openingHours !== undefined) settings.openingHours = String(openingHours).trim();

  await settings.save();

  res.json({
    success: true,
    message: 'Store settings saved successfully.',
    settings,
  });
});

module.exports = {
  getSettings,
  updateSettings,
};
