const slugifyLib = require('slugify');
const Product = require('../models/Product');

async function generateUniqueSlug(name, excludeId = null) {
  const base =
    slugifyLib(name, { lower: true, strict: true, trim: true }) ||
    `item-${Date.now()}`;
  let slug = base;
  let counter = 1;

  // Loop until unique slug is found
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const exists = await Product.exists(query);
    if (!exists) return slug;
    counter += 1;
    slug = `${base}-${counter}`;
  }
}

module.exports = { generateUniqueSlug };
