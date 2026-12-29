const mongoose = require('mongoose');

const siteSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'global',
    },
    storeName: {
      type: String,
      default: "Nayem's Kitchen Diary",
    },
    tagline: {
      type: String,
      default: 'Fresh • Delicious • Sweet • Tasty',
    },
    isStoreOpen: {
      type: Boolean,
      default: true,
    },
    closedMessage: {
      type: String,
      default:
        'Our ovens are resting right now! We will resume accepting fresh orders shortly.',
    },
    deliveryChargeInsideCity: {
      type: Number,
      default: 70,
      min: 0,
    },
    deliveryChargeOutsideCity: {
      type: Number,
      default: 150,
      min: 0,
    },
    freeDeliveryThreshold: {
      type: Number,
      default: 2500,
      min: 0,
    },
    promoBanner: {
      enabled: { type: Boolean, default: true },
      text: {
        type: String,
        default: 'Sweet Celebration Offer: Enjoy 10% OFF orders with code SWEET10!',
      },
      code: { type: String, default: 'SWEET10' },
      discountPercent: { type: Number, default: 10, min: 0, max: 75 },
    },
    contactPhone: {
      type: String,
      default: '+880 1800-000000',
    },
    contactEmail: {
      type: String,
      default: 'hello@nayemskitchendiary.com',
    },
    storeAddress: {
      type: String,
      default: 'C&B, Chandgaon, Chittagong',
    },
    openingHours: {
      type: String,
      default: 'Daily, 9:00 AM – 10:00 PM',
    },
    currencySymbol: {
      type: String,
      default: '৳',
    },
  },
  {
    timestamps: true,
  }
);

siteSettingsSchema.statics.getSingleton = async function getSingleton() {
  let settings = await this.findOne({ key: 'global' });
  if (!settings) {
    settings = await this.create({ key: 'global' });
  }
  return settings;
};

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
