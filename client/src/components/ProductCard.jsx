import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import {
  formatCurrency,
  getDiscountPercent,
  getProductImage,
  handleImageError,
} from '../lib/format';

export default function ProductCard({ product, index = 0 }) {
  const { addToCart } = useCart();
  const { settings } = useSettings();
  const sym = settings.currencySymbol || '৳';
  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price;
  const discountPct = hasDiscount
    ? getDiscountPercent(product.price, product.discountPrice)
    : 0;
  const displayPrice = hasDiscount ? product.discountPrice : product.price;
  const outOfStock = (product.stock ?? 0) <= 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25) }}
      className="card-bakery group flex flex-col overflow-hidden hover:-translate-y-1 hover:shadow-soft"
    >
      <Link
        to={`/product/${product.slug || product._id}`}
        className="relative aspect-square overflow-hidden bg-brand-blush"
      >
        <img
          key={getProductImage(product)}
          src={getProductImage(product)}
          alt={product.name}
          loading="lazy"
          onError={(e) => handleImageError(e, product.category || product.name)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-full bg-brand-berry px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              -{discountPct}%
            </span>
          )}
          {product.isBestSeller && (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-brand-berry shadow-sm backdrop-blur-sm">
              Best Seller
            </span>
          )}
        </div>

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-brand-choco/45 backdrop-blur-[2px]">
            <span className="rounded-full bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-choco">
              Sold Out
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold uppercase tracking-wider text-brand-pink">
            {product.category}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-brand-choco-muted">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {(product.rating || 4.9).toFixed(1)}
          </span>
        </div>

        <Link to={`/product/${product.slug || product._id}`}>
          <h3 className="line-clamp-2 font-display text-lg font-bold leading-snug text-brand-choco transition hover:text-brand-berry">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-choco-muted">
          {product.description}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold text-brand-berry">
                {formatCurrency(displayPrice, sym)}
              </span>
              {hasDiscount && (
                <span className="text-xs font-medium text-brand-choco-muted/70 line-through">
                  {formatCurrency(product.price, sym)}
                </span>
              )}
            </div>
            {product.weightOptions?.[0]?.label && (
              <p className="text-[11px] text-brand-choco-muted">
                Starting from {product.weightOptions[0].label}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, { qty: 1 })}
            aria-label={`Add ${product.name} to cart`}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand-pink-soft px-3.5 text-xs font-bold text-brand-berry transition hover:bg-brand-berry hover:text-white disabled:opacity-40"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
