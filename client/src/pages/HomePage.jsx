import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Sparkles,
  Heart,
  Clock,
  ShieldCheck,
  Truck,
  Star,
  Copy,
  Check,
  Award,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import ProductCard from '../components/ProductCard';
import { useSettings } from '../context/SettingsContext';
import { handleImageError } from '../lib/format';

const CATEGORY_CARDS = [
  {
    name: 'Cakes',
    subtitle: 'Signature layered sponges',
    image: '/images/red-velvet-cake.jpg',
  },
  {
    name: 'Cupcakes',
    subtitle: 'Swirled buttercream boxes',
    image: '/images/rose-vanilla-cupcakes.jpg',
  },
  {
    name: 'Cookies',
    subtitle: 'Gooey brown-butter chunks',
    image: '/images/brown-butter-cookies.jpg',
  },
  {
    name: 'Pastries',
    subtitle: 'Flaky French lamination',
    image: '/images/strawberry-pastry.jpg',
  },
  {
    name: 'Custom Orders',
    subtitle: 'Weddings & milestones',
    image: '/images/custom-floral-cake.jpg',
  },
];

const TESTIMONIALS = [
  {
    name: 'Mehnaz Chowdhury',
    area: 'Khulshi, Chattogram',
    rating: 5,
    quote:
      'The Signature Red Velvet Cake stole the show at my sister’s birthday! Moist crimson sponge, balanced cream cheese frosting, and gorgeous presentation.',
  },
  {
    name: 'Rashedul Islam',
    area: 'Panchlaish, Chattogram',
    rating: 5,
    quote:
      'Ordered the Rose Vanilla Cupcakes and Brown Butter Cookies for our anniversary tea. Delivered right on time and still smelled fresh from the oven.',
  },
  {
    name: 'Nusrat Jahan',
    area: 'GEC Circle, Chattogram',
    rating: 5,
    quote:
      'Paying via bKash was effortless and tracking my order from Pending to Baking to Out for Delivery made the surprise so stress-free. Highly recommend!',
  },
];

export default function HomePage() {
  const { settings } = useSettings();
  const [bestSellers, setBestSellers] = useState([]);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [prodRes, catRes] = await Promise.all([
          api.get('/products?bestSeller=true&limit=4'),
          api.get('/products/categories'),
        ]);
        if (!active) return;
        setBestSellers(prodRes.data.products || []);
        const map = {};
        (catRes.data.categories || []).forEach((c) => {
          map[c.name] = c.count;
        });
        setCategoryCounts(map);
      } catch {
        // Gracefully display empty state if backend not connected yet
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleCopyCode = async () => {
    const code = settings.promoBanner?.code || 'SWEET10';
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      toast.success(`Promo code ${code} copied!`);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.success(`Use code ${code} at checkout!`);
    }
  };

  return (
    <div className="space-y-14 pb-8 sm:space-y-20">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFF0F5] via-brand-blush to-white pt-8 pb-16 sm:pt-14 sm:pb-24">
        {/* Soft decorative blush blobs */}
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-pink/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-brand-berry/10 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-pink/30 bg-white/90 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand-berry shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-brand-pink" />
              Fresh • Delicious • Sweet • Tasty
            </div>

            <h1 className="font-display text-[34px] font-bold leading-[1.15] text-brand-choco sm:text-5xl lg:text-[56px]">
              Baked fresh with love at{' '}
              <span className="mt-1 block font-script font-normal text-brand-berry">
                Nayem&apos;s Kitchen Diary
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-choco-light sm:text-lg">
              Handcrafted celebration cakes, rose-swirled cupcakes, chewy brown-butter
              cookies, and flaky French pastries — baked in small batches daily and
              delivered across Chattogram &amp; beyond.
            </p>

            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
              <Link to="/shop" className="btn-primary !px-6 !py-3.5 !text-base sm:!px-7">
                Explore Bakery Menu
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                to="/shop?category=Custom%20Orders"
                className="btn-outline !px-6 !py-3.5 !text-base sm:!px-7"
              >
                Order Custom Cake
              </Link>
            </div>

            {/* Social proof row */}
            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-brand-pink/20 pt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-6">
              <div>
                <div className="flex items-center gap-1 text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400" />
                  ))}
                  <span className="ml-1.5 text-sm font-bold text-brand-choco">4.9</span>
                </div>
                <p className="mt-0.5 text-xs text-brand-choco-muted">
                  From 1,200+ happy sweet lovers
                </p>
              </div>
              <div className="hidden h-8 w-px bg-brand-pink/25 sm:block" />
              <div>
                <p className="font-display text-lg font-bold text-brand-berry">100%</p>
                <p className="text-xs text-brand-choco-muted">Pure Butter &amp; Fresh Eggs</p>
              </div>
              <div className="hidden h-8 w-px bg-brand-pink/25 sm:block" />
              <div className="col-span-2 sm:col-span-1">
                <p className="font-display text-lg font-bold text-brand-berry">bKash / COD</p>
                <p className="text-xs text-brand-choco-muted">Easy Flexible Checkout</p>
              </div>
            </div>
          </motion.div>

          {/* Hero Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="relative pb-6 sm:pb-0 lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-[2rem] border-4 border-white shadow-soft">
              <img
                src="/images/hero-bakery.jpg"
                alt="Nayem's Kitchen Diary artisan bakery spread"
                onError={(e) => handleImageError(e, "Freshly Baked Daily")}
                className="aspect-[4/3] w-full object-cover sm:aspect-[5/4]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-choco/30 via-transparent to-transparent" />
            </div>

            {/* Floating official logo emblem */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-2 left-3 right-3 flex items-center gap-3 rounded-2xl border border-brand-pink/25 bg-white/95 p-3 shadow-soft backdrop-blur-md sm:-bottom-6 sm:-left-6 sm:right-auto sm:p-4"
            >
              <img
                src="/logo.png"
                alt="Nayem's Kitchen Diary official logo"
                className="h-12 w-12 shrink-0 rounded-full border-2 border-brand-pink/40 object-cover sm:h-16 sm:w-16"
              />
              <div className="min-w-0">
                <p className="truncate font-script text-base text-brand-choco sm:text-lg">
                  Signature Red Velvet
                </p>
                <p className="truncate text-xs font-semibold text-brand-berry">
                  House bestseller • Baked daily
                </p>
              </div>
            </motion.div>

            {/* Floating freshness pill */}
            <div className="absolute -right-2 top-5 hidden items-center gap-2 rounded-full border border-brand-pink/25 bg-white/95 px-4 py-2 text-xs font-bold text-brand-berry shadow-md backdrop-blur-md sm:flex">
              <Award className="h-4 w-4 text-brand-pink" />
              Same-Day Chattogram Delivery
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
              Handcrafted Daily
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-brand-choco sm:text-4xl">
              Featured Categories
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-berry transition hover:gap-2.5"
          >
            View All Treats <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
          {CATEGORY_CARDS.map((cat, idx) => (
            <motion.div
              key={cat.name}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
            >
              <Link
                to={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="group block overflow-hidden rounded-3xl border border-brand-pink/15 bg-white p-2.5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand-pink/40 hover:shadow-soft"
              >
                <div className="aspect-square overflow-hidden rounded-2xl bg-brand-blush">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    onError={(e) => handleImageError(e, cat.name)}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
                <div className="px-1.5 pb-1.5 pt-3 text-center">
                  <h3 className="font-display text-base font-bold text-brand-choco group-hover:text-brand-berry">
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-brand-choco-muted">
                    {categoryCounts[cat.name]
                      ? `${categoryCounts[cat.name]} items`
                      : cat.subtitle}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Best Sellers */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
              Most Loved
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-brand-choco sm:text-4xl">
              Kitchen Best Sellers
            </h2>
          </div>
          <Link to="/shop?sort=popular" className="btn-outline !py-2.5">
            Shop Best Sellers
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, idx) => (
              <div
                key={idx}
                className="h-96 animate-pulse rounded-3xl border border-brand-pink/15 bg-white"
              />
            ))}
          </div>
        ) : bestSellers.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((product, index) => (
              <ProductCard key={product._id} product={product} index={index} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-brand-pink/40 bg-white p-10 text-center">
            <p className="font-display text-xl font-bold text-brand-choco">
              Our ovens are warming up!
            </p>
            <p className="mt-2 text-sm text-brand-choco-muted">
              Seed the database with <code className="rounded bg-brand-blush px-2 py-0.5 text-brand-berry">npm run seed</code> to populate all 8 signature treats.
            </p>
            <Link to="/shop" className="btn-primary mt-5">
              Go to Shop Menu
            </Link>
          </div>
        )}
      </section>

      {/* Why Choose Us */}
      <section className="bg-white/80 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
              The Diary Promise
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-brand-choco sm:text-4xl">
              Crafted with care, slice by slice
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Heart,
                title: 'Pure Ingredients',
                desc: 'Belgian couverture chocolate, real cream cheese, cultured butter, and zero artificial preservatives.',
              },
              {
                icon: Clock,
                title: 'Baked to Order',
                desc: 'Never frozen or mass-produced. Every cake and box is freshly baked right before dispatch.',
              },
              {
                icon: Truck,
                title: 'Safe Chilled Delivery',
                desc: 'Careful box handling with delivery across Chattogram and nationwide courier options.',
              },
              {
                icon: ShieldCheck,
                title: 'Trusted Checkout',
                desc: 'Pay smoothly via bKash, Nagad, Rocket, Cards (SSLCommerz), or Cash on Delivery.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-3xl border border-brand-pink/15 bg-brand-cream p-6 text-center transition hover:shadow-card"
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-pink-soft text-brand-berry">
                  <item.icon className="h-7 w-7" />
                </div>
                <h3 className="font-display text-lg font-bold text-brand-choco">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-brand-choco-muted">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
            Sweet Words
          </span>
          <h2 className="mt-1 font-display text-3xl font-bold text-brand-choco sm:text-4xl">
            Loved by Our Community
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, idx) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.08 }}
              className="card-bakery flex flex-col p-6 sm:p-7"
            >
              <div className="mb-4 flex items-center gap-1 text-amber-400">
                {[...Array(t.rating)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
              <p className="flex-1 text-sm leading-relaxed text-brand-choco-light italic">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="mt-5 flex items-center gap-3 border-t border-brand-pink/15 pt-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-pink-soft font-display text-base font-bold text-brand-berry">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-bold text-brand-choco">{t.name}</p>
                  <p className="text-xs text-brand-choco-muted">{t.area}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Promo CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-berry via-brand-berry-dark to-[#4E1029] p-6 text-white shadow-soft sm:p-12 lg:p-16">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-pink/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-12 h-64 w-64 rounded-full bg-brand-pink/20 blur-3xl" />

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-brand-pink-soft">
                <Sparkles className="h-3.5 w-3.5" />
                Sweet Celebration Perk
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl">
                Planning a birthday, Nikah, or surprise dessert box?
              </h2>
              <p className="mt-3 max-w-xl text-sm text-white/85 sm:text-base">
                Get {settings.promoBanner?.discountPercent || 10}% off your next online
                order with promo code{' '}
                <strong className="text-brand-pink-soft">
                  {settings.promoBanner?.code || 'SWEET10'}
                </strong>
                . Free delivery on orders above ৳{settings.freeDeliveryThreshold || 2500}!
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:col-span-4 lg:justify-end">
              {settings.promoBanner?.code && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/30 bg-white/15 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/25 sm:w-auto"
                >
                  {copiedCode ? (
                    <Check className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  Copy {settings.promoBanner.code}
                </button>
              )}
              <Link
                to="/shop"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-brand-berry shadow-lg transition hover:bg-brand-pink-soft sm:w-auto"
              >
                Order Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
