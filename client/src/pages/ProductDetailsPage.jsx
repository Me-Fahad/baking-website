import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShoppingBag,
  Zap,
  Star,
  Plus,
  Minus,
  ChevronLeft,
  CheckCircle2,
  Truck,
  Sparkles,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  formatCurrency,
  getEffectivePrice,
  getProductImage,
  getFallbackImage,
  handleImageError,
} from '../lib/format';

export default function ProductDetailsPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { settings } = useSettings();
  const sym = settings.currencySymbol || '৳';

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedImage, setSelectedImage] = useState('');
  const [selectedWeight, setSelectedWeight] = useState('');
  const [selectedFlavor, setSelectedFlavor] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/products/${idOrSlug}`);
        if (!active) return;
        const p = data.product;
        setProduct(p);
        setRelated(data.related || []);
        setSelectedImage(getProductImage(p));
        setSelectedWeight(p.weightOptions?.[0]?.label || '1 lb');
        setSelectedFlavor(p.flavorOptions?.[0] || 'Classic');
        setQty(1);
      } catch (err) {
        if (active) setError(err.friendlyMessage || 'Product not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [idOrSlug]);

  if (loading) return <LoadingSpinner fullScreen message="Fetching fresh treat details..." />;

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-brand-choco">
          Oops, this treat wasn&apos;t found
        </h1>
        <p className="mt-2 text-sm text-brand-choco-muted">{error}</p>
        <Link to="/shop" className="btn-primary mt-6">
          Back to Menu
        </Link>
      </div>
    );
  }

  const effectiveUnitPrice = getEffectivePrice(product, selectedWeight);
  const weightDelta =
    product.weightOptions?.find((w) => w.label === selectedWeight)?.priceAdjustment || 0;
  const regularVariantPrice = Math.max(0, Number(product.price) + Number(weightDelta));
  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    effectiveUnitPrice < regularVariantPrice;
  const outOfStock = (product.stock ?? 0) <= 0;

  const images =
    product.images?.length > 0
      ? product.images
      : [getFallbackImage(product.category || product.name)];

  const handleAddToCart = () => {
    addToCart(product, { weight: selectedWeight, flavor: selectedFlavor, qty });
  };

  const handleOrderNow = () => {
    addToCart(product, {
      weight: selectedWeight,
      flavor: selectedFlavor,
      qty,
      openDrawer: false,
      silent: true,
    });
    if (isAuthenticated) {
      navigate('/checkout');
    } else {
      navigate('/login', { state: { from: '/checkout' } });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        to="/shop"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-berry transition hover:gap-2"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to Bakery Menu
      </Link>

      <div className="grid gap-7 rounded-[2rem] border border-brand-pink/20 bg-white p-4 shadow-card sm:gap-10 sm:p-8 lg:grid-cols-12 lg:p-10">
        {/* Image Gallery */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl bg-brand-blush">
            <img
              key={selectedImage || getProductImage(product)}
              src={selectedImage || getProductImage(product)}
              alt={product.name}
              onError={(e) => handleImageError(e, product.category || product.name)}
              className="aspect-square w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`h-20 w-20 overflow-hidden rounded-2xl border-2 transition ${
                    selectedImage === img
                      ? 'border-brand-berry ring-2 ring-brand-pink/30'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${i + 1}`}
                    onError={(e) => handleImageError(e, product.category || product.name)}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-brand-pink-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-berry">
              {product.category}
            </span>
            {product.isBestSeller && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                <Sparkles className="h-3.5 w-3.5" /> Best Seller
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-choco-light">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {(product.rating || 4.9).toFixed(1)} • {product.soldCount || 0} sold
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold leading-tight text-brand-choco sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-display text-3xl font-extrabold text-brand-berry sm:text-4xl">
              {formatCurrency(effectiveUnitPrice, sym)}
            </span>
            {hasDiscount && (
              <span className="text-lg font-medium text-brand-choco-muted line-through">
                {formatCurrency(regularVariantPrice, sym)}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-brand-choco-light sm:text-base">
            {product.description}
          </p>

          {/* Weight / Box selector */}
          {product.weightOptions?.length > 0 && (
            <div className="mt-6">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-brand-choco">
                Select Size / Weight
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.weightOptions.map((opt) => {
                  const active = selectedWeight === opt.label;
                  const optPrice = getEffectivePrice(product, opt.label);
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSelectedWeight(opt.label)}
                      className={`rounded-2xl border-2 px-4 py-2.5 text-left text-xs font-bold transition ${
                        active
                          ? 'border-brand-berry bg-brand-pink-soft/60 text-brand-berry'
                          : 'border-brand-pink/20 bg-brand-cream text-brand-choco hover:border-brand-pink'
                      }`}
                    >
                      <span className="block">{opt.label}</span>
                      <span className="mt-0.5 block text-[11px] font-semibold opacity-80">
                        {formatCurrency(optPrice, sym)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Flavor selector */}
          {product.flavorOptions?.length > 0 && (
            <div className="mt-6">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-brand-choco">
                Select Flavor
              </p>
              <div className="flex flex-wrap gap-2">
                {product.flavorOptions.map((flavor) => {
                  const active = selectedFlavor === flavor;
                  return (
                    <button
                      key={flavor}
                      type="button"
                      onClick={() => setSelectedFlavor(flavor)}
                      className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-brand-berry bg-brand-berry text-white'
                          : 'border-brand-pink/25 bg-white text-brand-choco hover:border-brand-pink'
                      }`}
                    >
                      {flavor}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Stock */}
          <div className="mt-6 flex flex-wrap items-center gap-5">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brand-choco">
                Quantity
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-brand-pink/25 bg-brand-cream p-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand-berry shadow-sm hover:bg-brand-pink-soft"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[32px] text-center text-sm font-bold text-brand-choco">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                  disabled={outOfStock}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand-berry shadow-sm hover:bg-brand-pink-soft"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="sm:pt-5">
              {outOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-red-600">
                  Currently Sold Out
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Freshly Available ({product.stock} in stock)
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAddToCart}
              className="btn-outline !py-3.5"
            >
              <ShoppingBag className="h-5 w-5" />
              Add to Cart
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleOrderNow}
              className="btn-primary !py-3.5"
            >
              <Zap className="h-5 w-5" />
              Order Now ({formatCurrency(effectiveUnitPrice * qty, sym)})
            </button>
          </div>

          {/* Assurance strip */}
          <div className="mt-8 grid gap-3 rounded-2xl bg-brand-blush p-4 text-xs text-brand-choco-light sm:grid-cols-2">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-brand-berry" />
              <span>
                Delivery: ৳{settings.deliveryChargeInsideCity} inside Chattogram (Free
                over ৳{settings.freeDeliveryThreshold})
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-berry" />
              <span>bKash, Nagad, Rocket, Cards &amp; COD supported</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 font-display text-2xl font-bold text-brand-choco sm:text-3xl">
            You Might Also Crave
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item, idx) => (
              <ProductCard key={item._id} product={item} index={idx} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
