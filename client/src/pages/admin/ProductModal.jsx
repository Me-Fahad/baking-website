import { useState, useEffect } from 'react';
import { X, Upload, Plus, Trash2, Loader2, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { CATEGORIES, handleImageError } from '../../lib/format';

const PRODUCT_CATEGORIES = CATEGORIES.filter((c) => c !== 'All');

export default function ProductModal({ open, onClose, initialProduct, onSaved }) {
  const isEditing = Boolean(initialProduct?._id);

  const [form, setForm] = useState({
    name: '',
    category: 'Cakes',
    price: '',
    discountPrice: '',
    stock: 10,
    description: '',
    images: [],
    imageUrlInput: '',
    weightOptions: [{ label: '1 lb', priceAdjustment: 0 }],
    flavorInput: 'Classic',
    isFeatured: false,
    isBestSeller: false,
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialProduct) {
      setForm({
        name: initialProduct.name || '',
        category: initialProduct.category || 'Cakes',
        price: initialProduct.price ?? '',
        discountPrice: initialProduct.discountPrice ?? '',
        stock: initialProduct.stock ?? 0,
        description: initialProduct.description || '',
        images: Array.isArray(initialProduct.images) ? [...initialProduct.images] : [],
        imageUrlInput: '',
        weightOptions:
          initialProduct.weightOptions?.length > 0
            ? initialProduct.weightOptions.map((w) => ({
                label: w.label,
                priceAdjustment: w.priceAdjustment ?? 0,
              }))
            : [{ label: '1 lb', priceAdjustment: 0 }],
        flavorInput: (initialProduct.flavorOptions || ['Classic']).join(', '),
        isFeatured: Boolean(initialProduct.isFeatured),
        isBestSeller: Boolean(initialProduct.isBestSeller),
      });
    } else {
      setForm({
        name: '',
        category: 'Cakes',
        price: '',
        discountPrice: '',
        stock: 15,
        description: '',
        images: [],
        imageUrlInput: '',
        weightOptions: [
          { label: '0.5 lb', priceAdjustment: -400 },
          { label: '1 lb', priceAdjustment: 0 },
          { label: '2 lb', priceAdjustment: 900 },
        ],
        flavorInput: 'Classic Vanilla, Rich Chocolate',
        isFeatured: false,
        isBestSeller: false,
      });
    }
  }, [open, initialProduct]);

  if (!open) return null;

  const handleAddImageUrl = () => {
    const url = form.imageUrlInput.trim();
    if (!url) return;
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('/')) {
      toast.error('Enter a valid URL starting with https://, http://, or /');
      return;
    }
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, url],
      imageUrlInput: '',
    }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/products/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.url) {
        setForm((prev) => ({ ...prev, images: [...prev.images, data.url] }));
        toast.success(`Image uploaded (${data.storage})!`);
      }
    } catch (err) {
      toast.error(err.friendlyMessage || 'Image upload failed. Try pasting an image URL.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleWeightChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      weightOptions: prev.weightOptions.map((opt, idx) =>
        idx === index
          ? { ...opt, [field]: field === 'priceAdjustment' ? value : value }
          : opt
      ),
    }));
  };

  const addWeightOption = () => {
    setForm((prev) => ({
      ...prev,
      weightOptions: [...prev.weightOptions, { label: '', priceAdjustment: 0 }],
    }));
  };

  const removeWeightOption = (index) => {
    setForm((prev) => ({
      ...prev,
      weightOptions: prev.weightOptions.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const basePrice = Number(form.price);
    if (Number.isNaN(basePrice) || basePrice <= 0) {
      return toast.error('Enter a valid regular price.');
    }
    if (
      form.discountPrice !== '' &&
      (Number(form.discountPrice) < 0 || Number(form.discountPrice) >= basePrice)
    ) {
      return toast.error('Discount price must be lower than the regular price.');
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      price: basePrice,
      discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
      stock: Math.max(0, parseInt(form.stock, 10) || 0),
      description: form.description.trim(),
      images: form.images,
      weightOptions: form.weightOptions
        .filter((w) => w.label.trim())
        .map((w) => ({
          label: w.label.trim(),
          priceAdjustment: Number(w.priceAdjustment) || 0,
        })),
      flavorOptions: form.flavorInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      isFeatured: form.isFeatured,
      isBestSeller: form.isBestSeller,
    };

    setSaving(true);
    try {
      if (isEditing) {
        const { data } = await api.put(`/products/${initialProduct._id}`, payload);
        toast.success(data.message || 'Product updated!');
      } else {
        const { data } = await api.post('/products', payload);
        toast.success(data.message || 'Product added!');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-choco/50 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-brand-pink/20 px-4 py-4 sm:px-6">
          <h2 className="font-display text-lg font-bold text-brand-choco sm:text-xl">
            {isEditing ? 'Edit Bakery Product' : 'Add New Bakery Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-brand-choco-muted hover:bg-brand-blush"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Signature Red Velvet Cake"
                className="input-bakery"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-bakery"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Stock Quantity *
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="input-bakery"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Base Price (৳) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="1500"
                className="input-bakery"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Discount Price (৳ Optional)
              </label>
              <input
                type="number"
                min="0"
                value={form.discountPrice}
                onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                placeholder="1290"
                className="input-bakery"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
              Description *
            </label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe texture, sponge, frosting, and ideal occasions..."
              className="input-bakery resize-none"
            />
          </div>

          {/* Images */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
              Product Images (Upload or Paste URL)
            </label>
            <div className="flex flex-wrap gap-2">
              <label className="btn-outline cursor-pointer !px-4 !py-2.5 !text-xs">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {uploading ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                value={form.imageUrlInput}
                onChange={(e) => setForm({ ...form, imageUrlInput: e.target.value })}
                placeholder="https://... or /images/..."
                className="input-bakery w-full !py-2 sm:w-auto sm:flex-1"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="btn-pink !px-4 !py-2 !text-xs"
              >
                Add URL
              </button>
            </div>
            {form.images.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2.5">
                {form.images.map((img, i) => (
                  <div
                    key={i}
                    className="group relative h-20 w-20 overflow-hidden rounded-xl border border-brand-pink/25"
                  >
                    <img
                      src={img}
                      alt=""
                      onError={(e) => handleImageError(e, form.category || form.name || 'Preview')}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          images: prev.images.filter((_, idx) => idx !== i),
                        }))
                      }
                      className="absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white opacity-90 hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-brand-choco-muted">
                <ImageIcon className="h-3.5 w-3.5" /> No image added yet — fallback photo will display until added.
              </p>
            )}
          </div>

          {/* Weight Options */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Weight / Box Options (price adjustment from base)
              </label>
              <button
                type="button"
                onClick={addWeightOption}
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-berry hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Option
              </button>
            </div>
            <div className="space-y-2">
              {form.weightOptions.map((opt, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) => handleWeightChange(idx, 'label', e.target.value)}
                    placeholder="e.g. 1 lb or Box of 6"
                    className="input-bakery min-w-[130px] flex-1 !py-2"
                  />
                  <input
                    type="number"
                    value={opt.priceAdjustment}
                    onChange={(e) =>
                      handleWeightChange(idx, 'priceAdjustment', e.target.value)
                    }
                    placeholder="+/- ৳"
                    className="input-bakery w-24 !py-2 sm:w-28"
                  />
                  {form.weightOptions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeWeightOption(idx)}
                      className="rounded-xl p-2 text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Flavors */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
              Flavor Options (comma-separated)
            </label>
            <input
              type="text"
              value={form.flavorInput}
              onChange={(e) => setForm({ ...form, flavorInput: e.target.value })}
              placeholder="Classic Cream Cheese, Dark Ganache, Berry Swirl"
              className="input-bakery"
            />
          </div>

          {/* Flags */}
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-brand-choco">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                className="h-4 w-4 accent-brand-berry"
              />
              Featured Item
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-brand-choco">
              <input
                type="checkbox"
                checked={form.isBestSeller}
                onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                className="h-4 w-4 accent-brand-berry"
              />
              Best Seller Badge
            </label>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-brand-pink/15 pt-4 sm:flex-row sm:justify-end sm:gap-3">
            <button type="button" onClick={onClose} className="btn-outline !py-2.5">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary !py-2.5">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
