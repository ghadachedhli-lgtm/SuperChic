const Discount = require('../models/Discount');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getActiveDiscounts } = require('../utils/pricing');

const FIELDS = ['title', 'description', 'percentage', 'categories', 'products', 'startsAt', 'endsAt', 'active'];
const pick = (b) => Object.fromEntries(FIELDS.filter((f) => b[f] !== undefined).map((f) => [f, b[f]]));

exports.active = asyncHandler(async (_req, res) => {
  const ids = (await getActiveDiscounts()).map((d) => d._id);
  res.json({ success: true, data: await Discount.find({ _id: { $in: ids } }).populate('categories', 'name slug') });
});

exports.list = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await Discount.find().sort('-createdAt') });
});

exports.create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await Discount.create(pick(req.body)) });
});

exports.update = asyncHandler(async (req, res) => {
  const d = await Discount.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
  if (!d) throw new ApiError(404, 'Discount not found');
  res.json({ success: true, data: d });
});

exports.remove = asyncHandler(async (req, res) => {
  const d = await Discount.findByIdAndDelete(req.params.id);
  if (!d) throw new ApiError(404, 'Discount not found');
  res.json({ success: true });
});
