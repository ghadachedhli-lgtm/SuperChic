const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { withPricing } = require('../utils/pricing');

/** Cart with live prices, so a stale price can never reach checkout. */
async function present(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  const items = [];
  for (const it of cart?.items || []) {
    if (!it.product) continue;
    const priced = await withPricing(it.product);
    const variant = priced.colors?.find((c) => c.name === it.color);
    items.push({
      _id: it._id, product: priced, size: it.size, color: it.color, image: variant?.images?.[0] || priced.images?.[0], quantity: it.quantity,
      lineTotal: +(priced.salePrice * it.quantity).toFixed(2),
    });
  }
  return { items, total: +items.reduce((s, i) => s + i.lineTotal, 0).toFixed(2) };
}
exports.present = present;

const clampQty = (q) => Math.min(Math.max(parseInt(q, 10) || 1, 1), 20);

exports.get = asyncHandler(async (req, res) => res.json({ success: true, data: await present(req.user._id) }));

exports.addItem = asyncHandler(async (req, res) => {
  const { productId, size, color, quantity = 1 } = req.body;
  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');
  if (product.sizes.length && !product.sizes.includes(size)) throw new ApiError(400, 'Please choose a valid size');
  if (product.colors.length && !product.colors.some((c) => c.name === color)) throw new ApiError(400, 'Please choose a valid colour');

  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
  const existing = cart.items.find((i) => String(i.product) === String(product._id) && i.size === size && (i.color || '') === (color || ''));
  if (existing) existing.quantity = Math.min(existing.quantity + clampQty(quantity), 20);
  else cart.items.push({ product: product._id, size, color: product.colors.length ? color : undefined, quantity: clampQty(quantity) });
  await cart.save();
  res.status(201).json({ success: true, data: await present(req.user._id) });
});

exports.updateItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Cart item not found');
  item.quantity = clampQty(req.body.quantity);
  await cart.save();
  res.json({ success: true, data: await present(req.user._id) });
});

exports.removeItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = cart.items.filter((i) => String(i._id) !== req.params.itemId);
    await cart.save();
  }
  res.json({ success: true, data: await present(req.user._id) });
});

exports.clear = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.json({ success: true, data: { items: [], total: 0 } });
});
