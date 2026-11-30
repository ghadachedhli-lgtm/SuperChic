// End-to-end API check. Requires a running API + seeded DB:  npm run seed && npm run dev  (then) npm run test:api
const BASE = process.env.API_URL || 'http://localhost:3000/api/v1';
const ADMIN = { email: process.env.ADMIN_EMAIL || 'admin@superchic.com', password: process.env.ADMIN_PASSWORD || 'ChangeMe123!' };
let failed = 0;
const ok = (name, cond, extra = '') => { if (!cond) failed++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + extra}`); };

async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = {}; try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, ...json };
}

(async () => {
  // catalog
  let r = await api('/products?limit=48');
  ok('lists seeded products', r.status === 200 && r.pagination.total >= 20, JSON.stringify(r.pagination));
  r = await api('/products?gender=women&limit=48');
  ok('women page includes women + unisex, excludes beauty', r.data.every((p) => ['women', 'unisex'].includes(p.gender) && p.category.group !== 'beauty'));
  r = await api('/products?group=beauty&limit=48');
  ok('beauty group returns only beauty categories', r.data.length > 5 && r.data.every((p) => p.category.group === 'beauty'));
  r = await api('/products?category=dresses,knitwear');
  ok('multi-category filter works', r.data.length > 0 && r.data.every((p) => ['dresses', 'knitwear'].includes(p.category.slug)));
  r = await api('/products?sort=price-asc&limit=5');
  ok('sort by price ascending', r.data.every((p, i, a) => i === 0 || a[i - 1].price <= p.price));
  r = await api('/products?minPrice=100&maxPrice=150&limit=48');
  ok('price range filter', r.data.length > 0 && r.data.every((p) => p.price >= 100 && p.price <= 150));
  r = await api('/products?size=XL&gender=men&limit=48');
  ok('size filter', r.data.length > 0 && r.data.every((p) => p.sizes.includes('XL')));
  r = await api('/products?q=serum');
  ok('text search', r.data.length >= 2 && r.data.every((p) => /serum/i.test(p.name)));
  r = await api('/products?onSale=true&limit=48');
  ok('on-sale filter returns discounted items', r.data.length > 0 && r.data.every((p) => p.discountPercent > 0));
  r = await api('/products?page=2&limit=10');
  ok('pagination page 2', r.pagination.page === 2 && r.data.length === 10);
  r = await api('/products/facets?gender=women');
  ok('facets: categories/brands/sizes/price', r.data.categories.length > 3 && r.data.brands.length > 0 && r.data.sizes[0].name === 'XS' && r.data.price.max > r.data.price.min, JSON.stringify(r.data.price));
  r = await api('/discounts/active');
  ok('active promotions', r.data.length >= 3);
  r = await api('/products/featured');
  ok('featured products (in stock only)', r.data.length > 3 && r.data.every((p) => p.stock > 0));

  const list = (await api('/products?limit=48')).data;
  const sale = list.find((p) => p.discountPercent === 20);
  ok('sale price computed server-side', sale && Math.abs(sale.salePrice - sale.price * 0.8) < 0.01);
  const detail = await api(`/products/${sale._id}`);
  ok('product detail has related items', detail.data._id === sale._id && detail.related.length > 0);

  // auth
  const email = `t${Date.now()}@test.com`;
  r = await api('/auth/register', { method: 'POST', body: { name: 'Test User', email, password: 'password123', role: 'admin' } });
  ok('register creates customer (role escalation ignored)', r.status === 201 && r.user.role === 'customer');
  const token = r.token;
  r = await api('/auth/login', { method: 'POST', body: { email, password: 'wrong-password' } });
  ok('wrong password rejected', r.status === 401);
  r = await api('/auth/login', { method: 'POST', body: { email: { $gt: '' }, password: { $gt: '' } } });
  ok('NoSQL injection rejected', r.status === 400 || r.status === 401, String(r.status));

  // authorization
  r = await api('/products', { method: 'POST', token, body: { name: 'x' } });
  ok('customer cannot create products (403)', r.status === 403);
  r = await api('/admin/stats', { token });
  ok('customer cannot read admin stats (403)', r.status === 403);

  // cart + checkout
  const dress = list.find((p) => p.name.startsWith('Tiered'));
  r = await api('/cart/items', { method: 'POST', token, body: { productId: dress._id, size: 'M', quantity: 2 } });
  ok('add to cart', r.status === 201 && r.data.items[0].quantity === 2);
  r = await api('/cart/items', { method: 'POST', token, body: { productId: dress._id, size: 'M', quantity: 1 } });
  ok('same product+size merges quantity', r.data.items.length === 1 && r.data.items[0].quantity === 3);
  r = await api('/cart/items', { method: 'POST', token, body: { productId: dress._id, size: 'ZZ' } });
  ok('invalid size rejected', r.status === 400);
  const itemId = r.data?.items?.[0]?._id || (await api('/cart', { token })).data.items[0]._id;
  r = await api(`/cart/items/${itemId}`, { method: 'PATCH', token, body: { quantity: 2 } });
  ok('update quantity + totals', r.data.items[0].quantity === 2 && Math.abs(r.data.total - r.data.items[0].product.salePrice * 2) < 0.01);

  const soldOut = list.find((p) => p.stock === 0);
  await api('/cart/items', { method: 'POST', token, body: { productId: soldOut._id, size: 'M' } });
  r = await api('/orders', { method: 'POST', token, body: { shippingAddress: { line1: '1 Rue', city: 'Tunis', country: 'Tunisia' } } });
  ok('checkout blocked when an item is out of stock (409)', r.status === 409, `${r.status} ${r.message}`);
  const cartNow = (await api('/cart', { token })).data;
  const soldItem = cartNow.items.find((i) => i.product._id === soldOut._id);
  await api(`/cart/items/${soldItem._id}`, { method: 'DELETE', token });
  const stockBefore = (await api(`/products/${dress._id}`)).data.stock;

  r = await api('/orders', { method: 'POST', token, body: { shippingAddress: { line1: '' } } });
  ok('checkout requires address (400)', r.status === 400);
  r = await api('/orders', { method: 'POST', token, body: { shippingAddress: { line1: '1 Rue de Marseille', city: 'Tunis', country: 'Tunisia', phone: '+216' } } });
  ok('place order', r.status === 201 && r.data.status === 'pending' && r.data.items.length === 1, r.status + ' ' + r.message);
  const order = r.data;
  ok('order total uses server price', Math.abs(order.total - order.items[0].unitPrice * 2) < 0.01);
  ok('stock decremented', (await api(`/products/${dress._id}`)).data.stock === stockBefore - 2);
  ok('cart emptied after order', (await api('/cart', { token })).data.items.length === 0);

  // other user cannot see the order
  const other = await api('/auth/register', { method: 'POST', body: { name: 'Other', email: `o${Date.now()}@test.com`, password: 'password123' } });
  r = await api(`/orders/${order._id}`, { token: other.token });
  ok("another customer can't read my order (404)", r.status === 404);
  r = await api(`/orders/${order._id}`, { token });
  ok('owner reads own order', r.status === 200);

  // wishlist
  r = await api(`/wishlist/${dress._id}`, { method: 'POST', token });
  ok('wishlist add', r.status === 201 && r.data.length === 1);
  r = await api(`/wishlist/${dress._id}`, { method: 'DELETE', token });
  ok('wishlist remove', r.data.length === 0);

  // customer cancel -> restock
  r = await api(`/orders/${order._id}/cancel`, { method: 'POST', token });
  ok('customer cancels pending order', r.data?.status === 'cancelled');
  ok('stock restored on cancel', (await api(`/products/${dress._id}`)).data.stock === stockBefore);


  // colour variants
  const sw = list.find((p) => p.name === 'Relaxed Sweatshirt');
  ok('product exposes colour variants with photos', sw.colors.length === 2 && sw.colors.every((c) => c.images.length && c.hex));
  const cu = await api('/auth/register', { method: 'POST', body: { name: 'Colour Tester', email: `c${Date.now()}@test.com`, password: 'password123' } });
  r = await api('/cart/items', { method: 'POST', token: cu.token, body: { productId: sw._id, size: 'M' } });
  ok('colour required when a product has colours (400)', r.status === 400, r.message);
  r = await api('/cart/items', { method: 'POST', token: cu.token, body: { productId: sw._id, size: 'M', color: 'Neon' } });
  ok('unknown colour rejected (400)', r.status === 400);
  await api('/cart/items', { method: 'POST', token: cu.token, body: { productId: sw._id, size: 'M', color: 'Charcoal' } });
  r = await api('/cart/items', { method: 'POST', token: cu.token, body: { productId: sw._id, size: 'M', color: 'Sky Blue' } });
  ok('same product in two colours = two cart lines', r.data.items.length === 2, String(r.data.items.length));
  const blue = r.data.items.find((i) => i.color === 'Sky Blue');
  ok('cart line uses the photo of the chosen colour', blue.image === sw.colors[1].images[0], blue.image);
  r = await api('/orders', { method: 'POST', token: cu.token, body: { shippingAddress: { line1: '1 Rue', city: 'Tunis', country: 'Tunisia' } } });
  ok('order keeps colour + colour photo per line', r.status === 201 && r.data.items.some((i) => i.color === 'Sky Blue' && i.image === sw.colors[1].images[0]), r.message);
  await api(`/orders/${r.data._id}/cancel`, { method: 'POST', token: cu.token });

  // admin
  r = await api('/auth/login', { method: 'POST', body: ADMIN });
  ok('admin login', r.status === 200 && r.user.role === 'admin', r.message);
  const at = r.token;
  r = await api('/admin/stats', { token: at });
  ok('admin stats', r.status === 200 && r.data.products >= 20 && typeof r.data.revenue === 'number');
  r = await api('/admin/orders', { token: at });
  ok('admin lists orders', r.status === 200 && r.data.length >= 1);
  const cat = (await api('/categories')).data[0];
  r = await api('/products', { method: 'POST', token: at, body: { name: 'Test Item', price: 10, category: cat._id, sizes: ['S'], stock: 5, images: ['assets/products/graphic-tee.jpg'] } });
  ok('admin creates product', r.status === 201);
  const pid = r.data._id;
  r = await api(`/products/${pid}`, { method: 'PUT', token: at, body: { price: 12 } });
  ok('admin updates product', r.data.price === 12);
  r = await api(`/products/${pid}`, { method: 'DELETE', token: at });
  ok('admin deletes product', r.status === 200);
  r = await api('/categories', { method: 'POST', token: at, body: { name: 'Temp Cat', group: 'fashion' } });
  ok('admin creates category', r.status === 201 && r.data.slug === 'temp-cat');
  r = await api(`/categories/${r.data._id}`, { method: 'DELETE', token: at });
  ok('admin deletes empty category', r.status === 200);
  r = await api('/categories/' + cat._id, { method: 'DELETE', token: at });
  ok('cannot delete category that has products (409)', r.status === 409);

  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
