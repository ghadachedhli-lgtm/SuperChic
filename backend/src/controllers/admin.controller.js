const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

exports.stats = asyncHandler(async (_req, res) => {
  const [orders, products, customers, revenue, byStatus, lowStock] = await Promise.all([
    Order.countDocuments(),
    Product.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Product.find({ stock: { $lte: 5 } }).select('name stock').limit(10),
  ]);
  res.json({
    success: true,
    data: {
      orders, products, customers,
      revenue: revenue[0]?.total || 0,
      ordersByStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
      lowStock,
    },
  });
});

exports.users = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await User.find().sort('-createdAt') });
});
