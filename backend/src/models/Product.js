const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    gender: { type: String, enum: ['women', 'men', 'unisex'], default: 'unisex' },
    brand: String,
    images: [String],
    colors: [new mongoose.Schema({ name: { type: String, required: true }, hex: String, images: [String] }, { _id: false })],
    sizes: [String],
    tags: [String],
    details: [new mongoose.Schema({ label: String, value: String }, { _id: false })],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    reviews: [new mongoose.Schema({ name: String, rating: { type: Number, min: 1, max: 5 }, comment: String, date: Date }, { _id: false })],
    sku: { type: String, index: true, sparse: true },
    source: { type: String, default: 'seed' },
    stock: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
