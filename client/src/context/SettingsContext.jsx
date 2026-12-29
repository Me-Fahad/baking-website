import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../lib/api';

const DEFAULT_SETTINGS = {
  storeName: "Nayem's Kitchen Diary",
  tagline: 'Fresh • Delicious • Sweet • Tasty',
  isStoreOpen: true,
  closedMessage:
    'Our ovens are resting right now! We will resume accepting fresh orders shortly.',
  deliveryChargeInsideCity: 70,
  deliveryChargeOutsideCity: 150,
  freeDeliveryThreshold: 2500,
  promoBanner: {
    enabled: true,
    text: 'Sweet Celebration Offer: Enjoy 10% OFF orders with code SWEET10!',
    code: 'SWEET10',
    discountPercent: 10,
  },
  contactPhone: '+880 1800-000000',
  contactEmail: 'hello@nayemskitchendiary.com',
  storeAddress: 'C&B, Chandgaon, Chittagong',
  openingHours: 'Daily, 9:00 AM – 10:00 PM',
  currencySymbol: '৳',
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/settings');
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
    } catch {
      // Keep graceful defaults when API is unreachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return (
    <SettingsContext.Provider
      value={{ settings, loading, refreshSettings: fetchSettings, setSettings }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
