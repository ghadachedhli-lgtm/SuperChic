const mongoose = require('mongoose');
const env = require('../config/env');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Discount = require('../models/Discount');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const Order = require('../models/Order');
const slugify = require('../utils/slugify');

const P = (f) => `assets/products/${f}.jpg`;
const CLOTHES = ['XS', 'S', 'M', 'L', 'XL'];
const BELT = ['S', 'M', 'L'];
const ONE = ['One size'];

// [name, group, description, image]
const categories = [
  ['Dresses', 'fashion', 'Day-to-night dresses', 'tiered-ruffle-dress'],
  ['Outerwear', 'fashion', 'Coats and jackets', 'check-wool-coat'],
  ['Knitwear', 'fashion', 'Sweaters and cardigans', 'fair-isle-sweater'],
  ['Tops & Sweatshirts', 'fashion', 'Tees, tops and sweatshirts', 'washed-sweatshirt'],
  ['Activewear', 'fashion', 'Training and sport', 'training-crop-top'],
  ['Jewelry', 'accessories', 'Jewelry and belts', 'gold-jewelry-set'],
  ['Skincare', 'beauty', 'Serums, cleansers and care', 'night-repair-serum'],
  ['Makeup', 'beauty', 'Face, lips and kits', 'lip-cream-set'],
  ['Haircare', 'beauty', 'Shampoo and conditioners', 'argan-duo'],
];

// [name, category, gender, brand, price, image, sizes, stock, featured, description]
const products = [
  ['Tiered Ruffle Mini Dress', 'Dresses', 'women', 'SuperChic', 129, 'tiered-ruffle-dress', CLOTHES, 14, true, 'A fitted black mini dress with a ruffled, tiered skirt and cut-out shoulders. Lined, with a concealed back zip.'],
  ['Linen Belted Midi Dress', 'Dresses', 'women', 'SuperChic', 109, 'linen-midi-dress', CLOTHES, 22, true, 'A relaxed linen-blend shirt dress with short sleeves and a tie belt. Falls to the mid-calf.'],
  ['Satin Slip Dress', 'Dresses', 'women', 'SuperChic', 89, 'satin-slip-dress', CLOTHES, 30, false, 'A bias-cut slip dress in fluid satin with adjustable straps and a slim fit.'],
  ['Zip-Front Shirt Dress', 'Dresses', 'women', 'SuperChic', 149, 'zip-shirt-dress', CLOTHES, 9, false, 'A structured shirt dress in mint green with a full-length zip, matching belt and patch pockets.'],
  ['Colour-Block Puffer Jacket', 'Outerwear', 'women', 'SuperChic', 179, 'puffer-jacket', CLOTHES, 18, true, 'A lightweight puffer with a high collar, contrast shoulders and water-repellent finish.'],
  ['Check Wool-Blend Coat', 'Outerwear', 'women', 'SuperChic', 249, 'check-wool-coat', CLOTHES, 6, true, 'A longline coat in a warm wool blend with a subtle check, notch lapels and side pockets.'],
  ['Fair Isle Knit Sweater', 'Knitwear', 'women', 'SuperChic', 79, 'fair-isle-sweater', CLOTHES, 25, true, 'A soft crew-neck sweater with an all-over Fair Isle pattern, ribbed trims and a relaxed fit.'],
  ['Checked Knit Cardigan', 'Knitwear', 'women', 'SuperChic', 99, 'check-cardigan', CLOTHES, 4, false, 'An open-front cardigan in a camel check knit with a long, easy line.'],
  ['Relaxed Sweatshirt', 'Tops & Sweatshirts', 'women', 'SuperChic', 59, 'washed-sweatshirt', CLOTHES, 40, false, 'An easy, oversized sweatshirt in soft brushed cotton fleece. Available in two colours.'],
  ['Graphic Print Tee', 'Tops & Sweatshirts', 'women', 'Puma', 39, 'graphic-tee', CLOTHES, 60, false, 'A boxy cotton tee with a distressed graphic on the chest.'],
  ['Plaid Crop Top', 'Tops & Sweatshirts', 'women', 'SuperChic', 45, 'plaid-crop-top', CLOTHES, 0, false, 'A cropped, shrunken top in a bright plaid knit. Perfect with wide-leg denim.'],
  ['Training Crop Top', 'Activewear', 'women', 'Puma', 49, 'training-crop-top', CLOTHES, 28, false, 'A breathable cropped training top with moisture-wicking fabric and an all-over print.'],
  ['Gold Layered Jewelry Set', 'Jewelry', 'women', 'SuperChic', 199, 'gold-jewelry-set', ONE, 7, true, 'A matching set of earrings, necklace and bracelet in gold-tone brass with a sculptural spiral design.'],
  ['Plaid Leather Belt', 'Jewelry', 'women', 'SuperChic', 145, 'plaid-belt', BELT, 12, false, 'A tartan webbing belt with leather trims and a polished double-ring buckle.'],
  ['Dark Spot Serum', 'Skincare', 'unisex', 'EADEM', 42, 'dark-spot-serum', ONE, 70, true, 'A daily serum that targets dark spots and evens tone. 30 ml.'],
  ['Advanced Night Repair Serum', 'Skincare', 'unisex', 'Estée Lauder', 98, 'night-repair-serum', ONE, 3, true, 'A best-selling overnight serum that supports skin\'s natural repair. 50 ml.'],
  ['Hydrating Water Gel', 'Skincare', 'unisex', 'Neutrogena', 24, 'water-gel', ONE, 90, false, 'A lightweight, oil-free gel moisturiser with hyaluronic acid for 24-hour hydration. 50 g.'],
  ['Micellar Cleansing Water', 'Skincare', 'unisex', 'Garnier', 12, 'micellar-water', ONE, 150, false, 'Removes make-up and cleanses in one step, suitable for sensitive skin. 400 ml.'],
  ['Tea Tree Skincare Set', 'Skincare', 'unisex', 'The Body Shop', 48, 'tea-tree-set', ONE, 33, false, 'A four-piece set to clear and balance blemish-prone skin.'],
  ['Sheet Mask Collection', 'Skincare', 'unisex', 'SuperChic', 26, 'sheet-masks', ONE, 55, false, 'An assorted pack of ten hydrating sheet masks to refresh in minutes.'],
  ['Cleansing Essentials Set', 'Skincare', 'unisex', 'SuperChic', 38, 'cleansing-set', ONE, 20, false, 'A travel-friendly trio of cleansers and toners for a quick daily routine.'],
  ['Soft-Matte Foundation', 'Makeup', 'unisex', 'Haus Labs', 45, 'foundation', ONE, 41, false, 'A buildable, skin-like foundation with a soft-matte finish. 30 ml.'],
  ['Matte Lip Cream Set', 'Makeup', 'women', 'SuperChic', 32, 'lip-cream-set', ONE, 64, true, 'Six long-wear matte lip creams in muted berry and rose shades.'],
  ['Complete Makeup Kit', 'Makeup', 'women', 'Benefit', 64, 'makeup-kit', ONE, 16, false, 'A gift-ready kit with the brand\'s cult favourites for eyes, cheeks and brows.'],
  ['Argan Oil Shampoo & Conditioner', 'Haircare', 'unisex', 'OGX', 18, 'argan-duo', ONE, 80, false, 'A shampoo and conditioner duo infused with argan oil of Morocco for smooth, shiny hair. 385 ml each.'],
  ['Argan Oil Hair Trio', 'Haircare', 'unisex', 'OGX', 26, 'argan-trio', ONE, 45, false, 'Shampoo, conditioner and treatment in one value set for dry or frizzy hair.'],
];

// Real colour variants: each colour has its own photos.
const COLORS = {
  'Relaxed Sweatshirt': [
    { name: 'Charcoal', hex: '#4a4a4f', images: [P('washed-sweatshirt')] },
    { name: 'Sky Blue', hex: '#9ec3e6', images: [P('sky-blue-sweatshirt')] },
  ],
};

async function run() {
  await mongoose.connect(env.mongoUri);
  await Promise.all([User, Category, Product, Discount, Cart, Wishlist, Order].map((m) => m.deleteMany({})));

  await User.create({ name: 'Admin', email: env.adminEmail, password: env.adminPassword, role: 'admin' });

  const cats = await Category.insertMany(categories.map(([name, group, description, img]) => ({
    name, group, description, image: P(img), slug: slugify(name),
  })));
  const catId = Object.fromEntries(cats.map((c) => [c.name, c._id]));

  const prods = await Product.insertMany(products.map(([name, cat, gender, brand, price, img, sizes, stock, featured, description]) => ({
    name, category: catId[cat], gender, brand, price, images: [P(img)], sizes, stock, featured, description,
    colors: COLORS[name] || [], source: 'seed',
  })));
  const byName = Object.fromEntries(prods.map((p) => [p.name, p._id]));

  const now = new Date();
  const inDays = (n) => new Date(now.getTime() + n * 864e5);
  await Discount.create([
    { title: 'Winter Edit', description: '20% off outerwear and knitwear', percentage: 20, categories: [catId.Outerwear, catId.Knitwear], startsAt: now, endsAt: inDays(30) },
    { title: 'Beauty Week', description: '15% off skincare, makeup and haircare', percentage: 15, categories: [catId.Skincare, catId.Makeup, catId.Haircare], startsAt: now, endsAt: inDays(14) },
    { title: 'Dress Edit', description: '10% off all dresses', percentage: 10, categories: [catId.Dresses], startsAt: now, endsAt: inDays(30) },
    { title: 'Last Chance', description: 'Up to 30% off selected styles', percentage: 30, products: [byName['Checked Knit Cardigan'], byName['Plaid Leather Belt'], byName['Graphic Print Tee']], startsAt: now, endsAt: inDays(10) },
  ]);

  console.log(`Seeded: ${cats.length} categories, ${prods.length} products, 4 promotions`);
  console.log(`Admin login: ${env.adminEmail} / ${env.adminPassword}`);
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
