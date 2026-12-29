const mongoose = require('mongoose');
const Product = require('../models/Product');
const { generateUniqueSlug } = require('../utils/slugify');
const { asyncHandler, ApiError, sanitizeImageUrl } = require('../utils/helpers');
const { persistUploadedImage } = require('../middleware/upload');

function normalizeWeightOptions(input) {
  if (!Array.isArray(input) || input.length === 0) {
    return [{ label: '1 lb', priceAdjustment: 0 }];
  }
  const normalized = input
    .map((item) => {
      if (typeof item === 'string') {
        const label = item.trim();
        return label ? { label, priceAdjustment: 0 } : null;
      }
      if (item && typeof item === 'object' && item.label) {
        return {
          label: String(item.label).trim(),
          priceAdjustment: Number(item.priceAdjustment) || 0,
        };
      }
      return null;
    })
    .filter(Boolean);
  return normalized.length > 0 ? normalized : [{ label: '1 lb', priceAdjustment: 0 }];
}

function normalizeStringArray(input, fallback = []) {
  if (!Array.isArray(input)) return fallback;
  const cleaned = input.map((v) => String(v || '').trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : fallback;
}

const getProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    featured,
    bestSeller,
    minPrice,
    maxPrice,
    inStock,
    sort = 'newest',
    page = 1,
    limit = 24,
  } = req.query;

  const filter = {};

  if (search && String(search).trim()) {
    const escaped = String(search)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }

  if (category && category !== 'All') {
    filter.category = category;
  }

  if (featured === 'true') filter.isFeatured = true;
  if (bestSeller === 'true') filter.isBestSeller = true;
  if (inStock === 'true') filter.stock = { $gt: 0 };

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined && minPrice !== '') {
      filter.price.$gte = Math.max(0, Number(minPrice) || 0);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filter.price.$lte = Math.max(0, Number(maxPrice) || 0);
    }
    if (Object.keys(filter.price).length === 0) delete filter.price;
  }

  let sortOption = { createdAt: -1 };
  switch (sort) {
    case 'price_asc':
      sortOption = { price: 1 };
      break;
    case 'price_desc':
      sortOption = { price: -1 };
      break;
    case 'popular':
      sortOption = { soldCount: -1, rating: -1 };
      break;
    case 'name_asc':
      sortOption = { name: 1 };
      break;
    default:
      sortOption = { isFeatured: -1, createdAt: -1 };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortOption).skip(skip).limit(limitNum).lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

const getCategories = asyncHandler(async (req, res) => {
  const counts = await Product.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const map = counts.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  const categories = Product.CATEGORIES.map((name) => ({
    name,
    count: map[name] || 0,
  }));

  res.json({ success: true, categories });
});

const getProductByIdOrSlug = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  let product = null;

  if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
    product = await Product.findById(idOrSlug).lean();
  }
  if (!product) {
    product = await Product.findOne({ slug: idOrSlug }).lean();
  }
  if (!product) {
    throw new ApiError(404, 'Bakery item not found.');
  }

  const related = await Product.find({
    _id: { $ne: product._id },
    category: product.category,
  })
    .limit(4)
    .lean();

  res.json({
    success: true,
    product,
    related,
  });
});

const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    category,
    price,
    discountPrice,
    images,
    weightOptions,
    flavorOptions,
    stock = 10,
    isFeatured = false,
    isBestSeller = false,
  } = req.body;

  if (!name || !description || !category || price === undefined) {
    throw new ApiError(400, 'Name, description, category, and price are required.');
  }

  const basePrice = Number(price);
  if (Number.isNaN(basePrice) || basePrice < 0) {
    throw new ApiError(400, 'Price must be a valid non-negative number.');
  }

  let parsedDiscount = null;
  if (discountPrice !== undefined && discountPrice !== null && discountPrice !== '') {
    parsedDiscount = Number(discountPrice);
    if (Number.isNaN(parsedDiscount) || parsedDiscount < 0 || parsedDiscount >= basePrice) {
      throw new ApiError(400, 'Discount price must be a non-negative number lower than regular price.');
    }
  }

  const cleanImages = normalizeStringArray(images)
    .map(sanitizeImageUrl)
    .filter(Boolean);

  const slug = await generateUniqueSlug(name);

  const product = await Product.create({
    name: String(name).trim(),
    slug,
    description: String(description).trim(),
    category,
    price: basePrice,
    discountPrice: parsedDiscount,
    images: cleanImages,
    weightOptions: normalizeWeightOptions(weightOptions),
    flavorOptions: normalizeStringArray(flavorOptions, ['Classic']),
    stock: Math.max(0, parseInt(stock, 10) || 0),
    isFeatured: Boolean(isFeatured),
    isBestSeller: Boolean(isBestSeller),
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Bakery item created successfully.',
    product,
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Bakery item not found.');
  }

  const {
    name,
    description,
    category,
    price,
    discountPrice,
    images,
    weightOptions,
    flavorOptions,
    stock,
    isFeatured,
    isBestSeller,
  } = req.body;

  if (name !== undefined && String(name).trim() !== product.name) {
    product.name = String(name).trim();
    product.slug = await generateUniqueSlug(product.name, product._id);
  }
  if (description !== undefined) product.description = String(description).trim();
  if (category !== undefined) product.category = category;
  if (price !== undefined) {
    const basePrice = Number(price);
    if (Number.isNaN(basePrice) || basePrice < 0) {
      throw new ApiError(400, 'Price must be a valid non-negative number.');
    }
    product.price = basePrice;
  }
  if (discountPrice !== undefined) {
    if (discountPrice === null || discountPrice === '') {
      product.discountPrice = null;
    } else {
      const parsedDiscount = Number(discountPrice);
      if (Number.isNaN(parsedDiscount) || parsedDiscount < 0 || parsedDiscount >= product.price) {
        throw new ApiError(400, 'Discount price must be lower than the regular price.');
      }
      product.discountPrice = parsedDiscount;
    }
  }
  if (images !== undefined) {
    product.images = normalizeStringArray(images).map(sanitizeImageUrl).filter(Boolean);
  }
  if (weightOptions !== undefined) {
    product.weightOptions = normalizeWeightOptions(weightOptions);
  }
  if (flavorOptions !== undefined) {
    product.flavorOptions = normalizeStringArray(flavorOptions, ['Classic']);
  }
  if (stock !== undefined) {
    product.stock = Math.max(0, parseInt(stock, 10) || 0);
  }
  if (isFeatured !== undefined) product.isFeatured = Boolean(isFeatured);
  if (isBestSeller !== undefined) product.isBestSeller = Boolean(isBestSeller);

  await product.save();

  res.json({
    success: true,
    message: 'Bakery item updated successfully.',
    product,
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Bakery item not found.');
  }

  res.json({
    success: true,
    message: `"${product.name}" has been removed.`,
  });
});

const uploadProductImage = asyncHandler(async (req, res) => {
  const result = await persistUploadedImage(req.file, req);
  res.status(201).json({
    success: true,
    message: 'Image uploaded successfully.',
    ...result,
  });
});

module.exports = {
  getProducts,
  getCategories,
  getProductByIdOrSlug,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
};
