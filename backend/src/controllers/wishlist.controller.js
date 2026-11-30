const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { withPricing } = require('../utils/pricing');

const present = async (userId) => {
  const w = await Wishlist.findOne({ user: userId }).populate('products');
  return withPricing(w?.products || []);
};

exports.get = asyncHandler(async (req, res) => res.json({ success: true, data: await present(req.user._id) }));

exports.add = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId }))) throw new ApiError(404, 'Product not found');
  await Wishlist.updateOne({ user: req.user._id }, { $addToSet: { products: req.params.productId } }, { upsert: true });
  res.status(201).json({ success: true, data: await present(req.user._id) });
});

exports.remove = asyncHandler(async (req, res) => {
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  res.json({ success: true, data: await present(req.user._id) });
});
