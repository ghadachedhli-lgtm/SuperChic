const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    group: { type: String, enum: ['fashion', 'beauty', 'accessories'], default: 'fashion' },
    description: String,
    image: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Category', categorySchema);
