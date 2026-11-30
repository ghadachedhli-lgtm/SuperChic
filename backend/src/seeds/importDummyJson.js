/**
 * Imports real fashion / beauty / accessories products from DummyJSON (https://dummyjson.com)
 * into your database: descriptions, several photos per item, brands, ratings and reviews.
 *
 *   npm run import:dummyjson                 download from dummyjson.com (needs internet)
 *   npm run import:dummyjson -- --file x.json  use a local copy of products.json instead
 *
 * Safe to re-run: it only replaces products it imported before (source = "dummyjson").
 * Photos are loaded from DummyJSON's CDN. Colours are not part of DummyJSON, so these items have sizes only.
 */
const fs = require('fs');
const mongoose = require('mongoose');
const env = require('../config/env');
const Category = require('../models/Category');
const Product = require('../models/Product');
const slugify = require('../utils/slugify');

const CLOTHES = ['XS', 'S', 'M', 'L', 'XL'];
const ONE = ['One size'];
const shoes = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i));

// DummyJSON category -> our category / section / gender / sizes
const MAP = {
  'womens-dresses': { category: 'Dresses', group: 'fashion', gender: 'women', sizes: CLOTHES },
  tops: { category: 'Dresses', group: 'fashion', gender: 'women', sizes: CLOTHES, skip: (p) => /girl/i.test(p.title + p.tags.join(' ')) },
  'mens-shirts': { category: 'Tops & Sweatshirts', group: 'fashion', gender: 'men', sizes: CLOTHES },
  'womens-shoes': { category: 'Shoes', group: 'fashion', gender: 'women', sizes: shoes(36, 41) },
  'mens-shoes': { category: 'Shoes', group: 'fashion', gender: 'men', sizes: shoes(40, 45) },
  'womens-bags': { category: 'Bags', group: 'accessories', gender: 'women', sizes: ONE },
  'womens-jewellery': { category: 'Jewelry', group: 'accessories', gender: 'women', sizes: ONE },
  'womens-watches': { category: 'Watches', group: 'accessories', gender: 'women', sizes: ONE },
  'mens-watches': { category: 'Watches', group: 'accessories', gender: 'men', sizes: ONE },
  sunglasses: { category: 'Sunglasses', group: 'accessories', gender: 'unisex', sizes: ONE },
  fragrances: { category: 'Fragrance', group: 'beauty', gender: 'unisex', sizes: ONE },
  beauty: { category: 'Makeup', group: 'beauty', gender: 'unisex', sizes: ONE },
  'skin-care': { category: 'Skincare', group: 'beauty', gender: 'unisex', sizes: ONE },
};

async function load() {
  const i = process.argv.indexOf('--file');
  if (i > -1) return JSON.parse(fs.readFileSync(process.argv[i + 1], 'utf8'));
  const res = await fetch('https://dummyjson.com/products?limit=0');
  if (!res.ok) throw new Error(`DummyJSON responded ${res.status}`);
  return res.json();
}

const toProduct = (p, m, categoryId) => {
  const reviews = (p.reviews || []).map((r) => ({ name: r.reviewerName, rating: r.rating, comment: r.comment, date: r.date }));
  const details = [
    p.sku && { label: 'SKU', value: p.sku },
    p.warrantyInformation && !/no warranty/i.test(p.warrantyInformation) && { label: 'Warranty', value: p.warrantyInformation },
  ].filter(Boolean);
  return {
    name: p.title.trim(),
    description: p.description,
    price: p.price,
    category: categoryId,
    gender: m.gender,
    brand: p.brand || 'SuperChic',
    images: p.images?.length ? p.images : [p.thumbnail].filter(Boolean),
    sizes: m.sizes,
    stock: p.stock,
    tags: p.tags || [],
    details,
    rating: Math.round((p.rating || 0) * 10) / 10,
    reviewCount: reviews.length,
    reviews,
    sku: `DJ-${p.id}`,
    source: 'dummyjson',
    featured: false,
  };
};

async function run() {
  const data = await load();
  const items = (Array.isArray(data) ? data : data.products).filter((p) => MAP[p.category] && !MAP[p.category].skip?.(p));
  await mongoose.connect(env.mongoUri);

  const removed = await Product.deleteMany({ source: 'dummyjson' });

  // Reuse categories that exist; create the others (with a photo from their first product).
  const cats = {};
  for (const p of items) {
    const m = MAP[p.category];
    if (cats[m.category]) continue;
    const slug = slugify(m.category);
    cats[m.category] = (await Category.findOne({ slug }))
      || (await Category.create({ name: m.category, slug, group: m.group, image: p.images?.[0] || p.thumbnail, description: `${m.category}` }));
  }

  const docs = items.map((p) => toProduct(p, MAP[p.category], cats[MAP[p.category].category]._id));
  await Product.insertMany(docs);

  const per = {};
  docs.forEach((d) => { const c = Object.values(cats).find((x) => String(x._id) === String(d.category)).name; per[c] = (per[c] || 0) + 1; });
  console.log(`Removed ${removed.deletedCount} previously imported, imported ${docs.length} products:`);
  Object.entries(per).forEach(([c, n]) => console.log(`  ${c}: ${n}`));
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e.message); process.exit(1); });
