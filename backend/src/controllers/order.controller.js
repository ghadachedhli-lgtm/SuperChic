const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { present } = require('./cart.controller');

const restock = (items) =>
  Promise.all(items.map((i) => Product.updateOne({ _id: i.product?._id || i.product }, { $inc: { stock: i.quantity } })));

// Checkout: prices and stock come from the server, never from the client.
exports.create = asyncHandler(async (req, res) => {
  const { shippingAddress } = req.body;
  if (!shippingAddress?.line1 || !shippingAddress?.city || !shippingAddress?.country) {
    throw new ApiError(400, 'shippingAddress needs line1, city and country');
  }
  const cart = await present(req.user._id);
  if (!cart.items.length) throw new ApiError(400, 'Your cart is empty');

  // Reserve stock atomically per line; roll back everything if one line fails.
  const reserved = [];
  try {
    for (const it of cart.items) {
      const r = await Product.updateOne({ _id: it.product._id, stock: { $gte: it.quantity } }, { $inc: { stock: -it.quantity } });
      if (!r.modifiedCount) throw new ApiError(409, `Not enough stock for "${it.product.name}"`);
      reserved.push(it);
    }
  } catch (err) {
    await restock(reserved);
    throw err;
  }

  const order = await Order.create({
    user: req.user._id,
    items: cart.items.map((it) => ({
      product: it.product._id, name: it.product.name, image: it.image,
      size: it.size, color: it.color, quantity: it.quantity, unitPrice: it.product.salePrice,
    })),
    shippingAddress: {
      line1: shippingAddress.line1, city: shippingAddress.city, postalCode: shippingAddress.postalCode,
      country: shippingAddress.country, phone: shippingAddress.phone,
    },
    total: cart.total,
    history: [{ status: 'pending' }],
  });
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.status(201).json({ success: true, data: order });
});

exports.mine = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await Order.find({ user: req.user._id }).sort('-createdAt') });
});

exports.get = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  // Non-owners get a 404 rather than a 403 so order ids can't be probed.
  if (!order || (req.user.role !== 'admin' && String(order.user._id) !== String(req.user._id))) {
    throw new ApiError(404, 'Order not found');
  }
  res.json({ success: true, data: order });
});

exports.listAll = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  res.json({ success: true, data: await Order.find(filter).populate('user', 'name email').sort('-createdAt') });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!Order.STATUSES.includes(status)) throw new ApiError(400, `status must be one of: ${Order.STATUSES.join(', ')}`);
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status === 'cancelled') throw new ApiError(409, 'A cancelled order cannot change status');

  if (status === 'cancelled') await restock(order.items);
  order.status = status;
  order.history.push({ status });
  await order.save();
  res.json({ success: true, data: order });
});

// Customers may cancel their own order while it is still pending.
exports.cancel = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status !== 'pending') throw new ApiError(409, 'Only pending orders can be cancelled');
  await restock(order.items);
  order.status = 'cancelled';
  order.history.push({ status: 'cancelled' });
  await order.save();
  res.json({ success: true, data: order });
});
