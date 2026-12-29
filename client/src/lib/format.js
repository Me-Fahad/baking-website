function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function getFallbackImage(label = 'Bakery Treat') {
  const safeLabel = escapeXml(String(label || 'Bakery Treat').slice(0, 26));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF5F7"/>
        <stop offset="100%" stop-color="#FCE4EC"/>
      </linearGradient>
    </defs>
    <rect width="600" height="600" fill="url(#bg)"/>
    <circle cx="300" cy="255" r="96" fill="#FFFFFF" stroke="#F4A6BF" stroke-width="6"/>
    <path d="M250 280h100v26a12 12 0 0 1-12 12h-76a12 12 0 0 1-12-12v-26zm8-12c0-20 18-34 42-34s42 14 42 34H258z" fill="#E57399"/>
    <circle cx="300" cy="224" r="10" fill="#8E244D"/>
    <text x="300" y="405" text-anchor="middle" font-family="Georgia, serif" font-size="28" font-weight="700" fill="#3E2723">${safeLabel}</text>
    <text x="300" y="440" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" letter-spacing="2" fill="#8E244D">NAYEM&apos;S KITCHEN DIARY</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const FALLBACK_IMAGE = getFallbackImage("Bakery Treat");

export function handleImageError(event, label = 'Bakery Treat') {
  const img = event.currentTarget;
  img.onerror = null;
  img.src = getFallbackImage(label);
}

export function formatCurrency(amount, symbol = '৳') {
  const num = Number(amount) || 0;
  return `${symbol}${num.toLocaleString('en-BD', {
    maximumFractionDigits: 0,
  })}`;
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getEffectivePrice(product, weightLabel = null) {
  if (!product) return 0;
  const base =
    product.discountPrice !== null && product.discountPrice !== undefined
      ? Number(product.discountPrice)
      : Number(product.price);
  if (!weightLabel || !Array.isArray(product.weightOptions)) return Math.max(0, base);
  const opt = product.weightOptions.find((w) => w.label === weightLabel);
  const delta = opt ? Number(opt.priceAdjustment) || 0 : 0;
  return Math.max(0, base + delta);
}

export function getProductImage(productOrUrl) {
  if (typeof productOrUrl === 'string' && productOrUrl.trim()) {
    return productOrUrl.trim();
  }
  const first = productOrUrl?.images?.[0];
  if (typeof first === 'string' && first.trim()) return first.trim();
  return getFallbackImage(productOrUrl?.category || productOrUrl?.name || 'Bakery Treat');
}

export function getDiscountPercent(price, discountPrice) {
  if (!discountPrice || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

export const CATEGORIES = [
  'All',
  'Cakes',
  'Cupcakes',
  'Cookies',
  'Pastries',
  'Custom Orders',
];

export const ORDER_STATUSES = [
  'Pending',
  'Baking',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export const CHATTOGRAM_AREAS = [
  'GEC Circle',
  'Khulshi',
  'Panchlaish',
  'Nasirabad',
  'Agrabad',
  'Halishahar',
  'Jamalkhan',
  'Mehedibag',
  'Chawkbazar',
  'Muradpur',
  'Dampara',
  'Lalkhan Bazar',
  'Other Area',
];
