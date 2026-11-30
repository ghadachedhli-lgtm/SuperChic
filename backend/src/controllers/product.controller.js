const Product = require('../models/Product');
const Category = require('../models/Category');
const Discount = require('../models/Discount');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { withPricing, getActiveDiscounts } = require('../utils/pricing');

const SORTS = { newest: '-createdAt', 'price-asc': 'price', 'price-desc': '-price', name: 'name', rating: '-rating' };
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'One size'];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const csv = (v) => String(v).split(',').map((x) => x.trim()).filter(Boolean);

/**
 * Builds the Mongo filter shared by the listing and the facets.
 * - category: comma-separated slugs or ids
 * - group: fashion | beauty | accessories (comma-separated)
 * - gender: women/men also include unisex items; beauty is excluded unless group says otherwise
 * Returns null when the filter can never match (unknown category).
 */
async function buildFilter(query, { skipCategory = false } = {}) {
  const { q, category, group, gender, brand, size, minPrice, maxPrice, onSale } = query;
  const filter = {};
  const and = [];

  if (q) {
    const rx = new RegExp(escapeRegex(String(q)), 'i');
    filter.$or = [{ name: rx }, { brand: rx }];
  }
  if (gender) {
    const g = String(gender);
    filter.gender = g === 'women' || g === 'men' ? { $in: [g, 'unisex'] } : g;
  }
  if (brand) filter.brand = { $in: csv(brand) };
  if (size) filter.sizes = { $in: csv(size) };
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  if (group) {
    const ids = await Category.find({ group: { $in: csv(group) } }).distinct('_id');
    and.push({ category: { $in: ids } });
  } else if (gender) {
    const beauty = await Category.find({ group: 'beauty' }).distinct('_id');
    and.push({ category: { $nin: beauty } });
  }

  if (category && !skipCategory) {
    const parts = csv(category);
    const objectIds = parts.filter((p) => /^[0-9a-fA-F]{24}$/.test(p));
    const cats = await Category.find({ $or: [{ slug: { $in: parts.map((p) => p.toLowerCase()) } }, { _id: { $in: objectIds } }] }).distinct('_id');
    if (!cats.length) return null;
    and.push({ category: { $in: cats } });
  }

  if (onSale === 'true') {
    const discounts = await getActiveDiscounts();
    const ids = new Set(); const cats = new Set(); let global = false;
    discounts.forEach((d) => {
      if (!d.products?.length && !d.categories?.length) global = true;
      d.products?.forEach((p) => ids.add(String(p)));
      d.categories?.forEach((c) => cats.add(String(c)));
    });
    if (!global) and.push({ $or: [{ _id: { $in: [...ids] } }, { category: { $in: [...cats] } }] });
  }

  if (and.length) filter.$and = and;
  return filter;
}

exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 48);
  const empty = { success: true, data: [], pagination: { page, limit, total: 0, pages: 0 } };

  const filter = await buildFilter(req.query);
  if (!filter) return res.json(empty);

  const [items, total] = await Promise.all([
    Product.find(filter).select('-reviews').populate('category', 'name slug group').sort(SORTS[req.query.sort] || SORTS.newest)
      .skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({ success: true, data: await withPricing(items), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

// Filter options for the sidebar. Categories ignore the category filter so they stay clickable.
exports.facets = asyncHandler(async (req, res) => {
  const [withCat, noCat] = await Promise.all([buildFilter(req.query), buildFilter(req.query, { skipCategory: true })]);
  if (!withCat) return res.json({ success: true, data: { categories: [], brands: [], sizes: [], price: { min: 0, max: 0 } } });

  const [catRows, brandRows, sizeRows, cheapest, priciest] = await Promise.all([
    Product.aggregate([{ $match: noCat }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
    Product.aggregate([{ $match: withCat }, { $match: { brand: { $nin: [null, ''] } } }, { $group: { _id: '$brand', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Product.aggregate([{ $match: withCat }, { $unwind: '$sizes' }, { $group: { _id: '$sizes', count: { $sum: 1 } } }]),
    Product.findOne(withCat).sort('price').select('price').lean(),
    Product.findOne(withCat).sort('-price').select('price').lean(),
  ]);

  const counts = Object.fromEntries(catRows.map((r) => [String(r._id), r.count]));
  const cats = await Category.find({ _id: { $in: catRows.map((r) => r._id) } }).sort('name').lean();
  const rank = (s) => (SIZE_ORDER.includes(s) ? SIZE_ORDER.indexOf(s) : 99);

  res.json({
    success: true,
    data: {
      categories: cats.map((c) => ({ _id: c._id, name: c.name, slug: c.slug, group: c.group, image: c.image, count: counts[String(c._id)] })),
      brands: brandRows.map((b) => ({ name: b._id, count: b.count })),
      sizes: sizeRows.sort((a, b) => rank(a._id) - rank(b._id)).map((s) => ({ name: s._id, count: s.count })),
      price: { min: Math.floor(cheapest?.price || 0), max: Math.ceil(priciest?.price || 0) },
    },
  });
});

exports.featured = asyncHandler(async (_req, res) => {
  const items = await Product.find({ featured: true, stock: { $gt: 0 } }).select('-reviews').populate('category', 'name slug group').limit(8);
  res.json({ success: true, data: await withPricing(items) });
});

exports.get = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name slug group');
  if (!product) throw new ApiError(404, 'Product not found');
  const related = await Product.find({ category: product.category._id, _id: { $ne: product._id } })
    .select('-reviews').populate('category', 'name slug group').limit(4);
  res.json({ success: true, data: await withPricing(product), related: await withPricing(related) });
});

const FIELDS = ['name', 'description', 'price', 'category', 'gender', 'brand', 'images', 'colors', 'sizes', 'tags', 'details', 'stock', 'featured'];
const pick = (b) => Object.fromEntries(FIELDS.filter((f) => b[f] !== undefined).map((f) => [f, b[f]]));

exports.create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await Product.create(pick(req.body)) });
});

exports.update = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ success: true, data: product });
});

exports.remove = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  await Discount.updateMany({}, { $pull: { products: product._id } });
  res.json({ success: true });
});
