const mongoose = require('mongoose');

// A promotion. With no products/categories it applies to the whole catalog.
const discountSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: String,
    percentage: { type: Number, required: true, min: 1, max: 90 },
    categories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Discount', discountSchema);
