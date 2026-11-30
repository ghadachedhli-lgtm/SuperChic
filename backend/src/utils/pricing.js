const Discount = require('../models/Discount');

/** Discounts that are active right now. */
async function getActiveDiscounts() {
  const now = new Date();
  return Discount.find({
    active: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
    ],
  }).lean();
}

/** Best (highest) percentage applicable to a product. */
function bestPercent(product, discounts) {
  let best = 0;
  for (const d of discounts) {
    const byProduct = d.products?.some((id) => String(id) === String(product._id));
    const byCategory = d.categories?.some((id) => String(id) === String(product.category?._id || product.category));
    const global = !d.products?.length && !d.categories?.length;
    if (byProduct || byCategory || global) best = Math.max(best, d.percentage);
  }
  return best;
}

/** Adds salePrice / discountPercent to one or many products. */
async function withPricing(input) {
  const discounts = await getActiveDiscounts();
  const apply = (p) => {
    const obj = p.toObject ? p.toObject() : { ...p };
    const percent = bestPercent(obj, discounts);
    obj.discountPercent = percent;
    obj.salePrice = percent ? Math.round(obj.price * (100 - percent)) / 100 : obj.price;
    return obj;
  };
  return Array.isArray(input) ? input.map(apply) : apply(input);
}

module.exports = { getActiveDiscounts, withPricing };
