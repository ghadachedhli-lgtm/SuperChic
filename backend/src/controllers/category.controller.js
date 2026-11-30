const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const slugify = require('../utils/slugify');

exports.list = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await Category.find().sort('name') });
});

exports.create = asyncHandler(async (req, res) => {
  const { name, description, image, group } = req.body;
  if (!name) throw new ApiError(400, 'name is required');
  const category = await Category.create({ name, description, image, group, slug: slugify(name) });
  res.status(201).json({ success: true, data: category });
});

exports.update = asyncHandler(async (req, res) => {
  const { name, description, image, group } = req.body;
  const patch = { description, image, group };
  if (name) { patch.name = name; patch.slug = slugify(name); }
  const category = await Category.findByIdAndUpdate(req.params.id, patch, { new: true, runValidators: true });
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ success: true, data: category });
});

exports.remove = asyncHandler(async (req, res) => {
  if (await Product.exists({ category: req.params.id })) throw new ApiError(409, 'Category still has products');
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ success: true });
});
