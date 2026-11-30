const router = require('express').Router();
const { protect, admin } = require('../middlewares/auth');
const auth = require('../controllers/auth.controller');
const products = require('../controllers/product.controller');
const categories = require('../controllers/category.controller');
const discounts = require('../controllers/discount.controller');
const cart = require('../controllers/cart.controller');
const wishlist = require('../controllers/wishlist.controller');
const orders = require('../controllers/order.controller');
const adminCtl = require('../controllers/admin.controller');

router.get('/health', (_req, res) => res.json({ success: true, status: 'ok' }));

// auth
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.get('/auth/me', protect, auth.me);
router.patch('/auth/me', protect, auth.updateMe);

// catalog (public read, admin write)
router.get('/products', products.list);
router.get('/products/featured', products.featured);
router.get('/products/facets', products.facets);
router.get('/products/:id', products.get);
router.post('/products', admin, products.create);
router.put('/products/:id', admin, products.update);
router.delete('/products/:id', admin, products.remove);

router.get('/categories', categories.list);
router.post('/categories', admin, categories.create);
router.put('/categories/:id', admin, categories.update);
router.delete('/categories/:id', admin, categories.remove);

router.get('/discounts/active', discounts.active);
router.get('/discounts', admin, discounts.list);
router.post('/discounts', admin, discounts.create);
router.put('/discounts/:id', admin, discounts.update);
router.delete('/discounts/:id', admin, discounts.remove);

// customer
router.get('/cart', protect, cart.get);
router.post('/cart/items', protect, cart.addItem);
router.patch('/cart/items/:itemId', protect, cart.updateItem);
router.delete('/cart/items/:itemId', protect, cart.removeItem);
router.delete('/cart', protect, cart.clear);

router.get('/wishlist', protect, wishlist.get);
router.post('/wishlist/:productId', protect, wishlist.add);
router.delete('/wishlist/:productId', protect, wishlist.remove);

router.post('/orders', protect, orders.create);
router.get('/orders/mine', protect, orders.mine);
router.get('/orders/:id', protect, orders.get);
router.post('/orders/:id/cancel', protect, orders.cancel);

// admin
router.get('/admin/orders', admin, orders.listAll);
router.patch('/admin/orders/:id/status', admin, orders.updateStatus);
router.get('/admin/stats', admin, adminCtl.stats);
router.get('/admin/users', admin, adminCtl.users);

module.exports = router;
