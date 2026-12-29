import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../lib/api';
import ProductCard from '../components/ProductCard';
import { CATEGORIES } from '../lib/format';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';
  const initialSort = searchParams.get('sort') || 'newest';
  const initialSearch = searchParams.get('search') || '';

  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState(initialSort);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [inStockOnly, setInStockOnly] = useState(false);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync URL query params if user navigates via Navbar category links
  useEffect(() => {
    const paramCat = searchParams.get('category') || 'All';
    const paramSort = searchParams.get('sort') || 'newest';
    setCategory(paramCat);
    setSort(paramSort);
  }, [searchParams]);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (category && category !== 'All') params.set('category', category);
        if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
        if (sort) params.set('sort', sort);
        if (inStockOnly) params.set('inStock', 'true');
        params.set('limit', '50');

        const { data } = await api.get(`/products?${params.toString()}`);
        if (active) setProducts(data.products || []);
      } catch (err) {
        if (active) setError(err.friendlyMessage || 'Could not load bakery menu.');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      active = false;
    };
  }, [category, debouncedSearch, sort, inStockOnly]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setCategory('All');
    setSort('newest');
    setSearchInput('');
    setDebouncedSearch('');
    setInStockOnly(false);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
          Nayem&apos;s Kitchen Diary
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-brand-choco sm:text-5xl">
          Our Bakery Menu
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-brand-choco-muted sm:text-base">
          Browse handcrafted cakes, swirled cupcakes, chewy cookies, flaky pastries, and
          bespoke custom celebration creations.
        </p>
      </div>

      {/* Controls Bar */}
      <div className="mb-8 rounded-3xl border border-brand-pink/20 bg-white p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search */}
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-choco-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search cakes, cupcakes, cookies..."
              className="input-bakery pl-11 pr-10"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-brand-choco-muted hover:bg-brand-blush hover:text-brand-berry"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Sort & Stock Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-pink/25 bg-brand-cream px-4 py-2 text-xs font-semibold text-brand-choco">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-brand-pink accent-brand-berry"
              />
              In Stock Only
            </label>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-brand-berry" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort products"
                className="max-w-full flex-1 rounded-full border border-brand-pink/25 bg-brand-cream px-4 py-2 text-xs font-semibold text-brand-choco outline-none focus:border-brand-pink sm:flex-initial"
              >
                <option value="newest">Featured &amp; Newest</option>
                <option value="popular">Best Sellers</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-brand-pink/15 pt-4">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-brand-berry text-white shadow-sm'
                    : 'bg-brand-blush text-brand-choco-light hover:bg-brand-pink-soft hover:text-brand-berry'
                }`}
              >
                {cat}
              </button>
            );
          })}
          {(category !== 'All' || debouncedSearch || inStockOnly || sort !== 'newest') && (
            <button
              type="button"
              onClick={clearFilters}
              className="w-full text-left text-xs font-semibold text-brand-berry underline-offset-4 hover:underline sm:ml-auto sm:w-auto sm:text-right"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results count */}
      {!loading && !error && (
        <p className="mb-5 text-sm font-medium text-brand-choco-muted">
          Showing <span className="font-bold text-brand-choco">{products.length}</span>{' '}
          {products.length === 1 ? 'treat' : 'treats'}
          {category !== 'All' ? ` in ${category}` : ''}
        </p>
      )}

      {/* Grid */}
      {error ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
          <p className="font-semibold">{error}</p>
        </div>
      ) : loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, idx) => (
            <div
              key={idx}
              className="h-96 animate-pulse rounded-3xl border border-brand-pink/15 bg-white"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-brand-pink/40 bg-white px-6 py-16 text-center">
          <h3 className="font-display text-2xl font-bold text-brand-choco">
            No bakery items matched your search
          </h3>
          <p className="mt-2 text-sm text-brand-choco-muted">
            Try clearing filters or browsing all freshly baked treats.
          </p>
          <button type="button" onClick={clearFilters} className="btn-primary mt-6">
            Show Full Menu
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product, index) => (
            <ProductCard key={product._id} product={product} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}
