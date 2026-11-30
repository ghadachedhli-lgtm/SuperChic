const mongoose = require('mongoose');

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: String,
        image: String,
        size: String,
        color: String,
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true },
      },
    ],
    shippingAddress: {
      line1: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: String,
      country: { type: String, required: true },
      phone: String,
    },
    paymentMethod: { type: String, enum: ['cash_on_delivery'], default: 'cash_on_delivery' },
    total: { type: Number, required: true },
    status: { type: String, enum: STATUSES, default: 'pending' },
    history: [{ status: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

orderSchema.statics.STATUSES = STATUSES;
module.exports = mongoose.model('Order', orderSchema);
