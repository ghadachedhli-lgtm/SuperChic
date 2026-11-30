# SuperChic

A minimalist, luxury-style fashion e-commerce web app with a black and white design, built with **Angular** and a **Node.js + MongoDB** backend.

## Features

- Elegant home page with hero section, category showcase, current promotions and featured products
- Product catalog with search, filters, sorting and pagination
- Product details with size selection and related items
- Wishlist and persistent shopping cart
- Checkout and order tracking
- Secure authentication with JWT (customer and admin roles)
- Admin dashboard to manage products, categories, discounts and orders
- Fully responsive and accessible interface

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | Angular, TypeScript, SCSS |
| Backend | Node.js, Express, Mongoose |
| Database | MongoDB |
| Security | JWT, bcrypt, Helmet, CORS, rate limiting |

## Getting started

```bash
# Clone the repository
git clone https://github.com/ghadachedhli-lgtm/SuperChic.git
cd SuperChic

# Backend
cd backend
cp .env.example .env      # then set JWT_SECRET and MONGODB_URI
npm install
npm run seed
npm run dev

# Frontend (in a new terminal)
cd frontend
npm install
ng serve
```

The app runs at `http://localhost:4200` and the API at `http://localhost:3000/api/v1`.
`npm run seed` creates sample categories, products and promotions, plus an admin account
(`ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`). **It wipes the existing collections**, and you should change the
admin password before deploying. Product images live in `frontend/src/assets/products`; the admin form takes an image
path or URL (there is no upload yet).

## Project structure

```
superchic/
├── frontend/                 # Angular 15 (standalone components, lazy-loaded routes)
│   └── src/app/
│       ├── core/             # models, API services, auth interceptor + guards
│       ├── shared/           # header (mega-menu), footer, bag drawer, search, product card, pipes
│       └── features/         # home, catalog, product, cart, checkout, auth, account, wishlist, admin, static
├── backend/                  # Express API (models, controllers, routes, middlewares, seeds)
└── design-source/            # original, unoptimised images (not shipped with the app)
```

## Richer products (real fake-shop data)

The demo seed has 26 hand-picked items. To fill the store with more realistic data, import products from
[DummyJSON](https://dummyjson.com) (needs internet; run it after `npm run seed`, with the API **not** required):

```bash
cd backend
npm run import:dummyjson
```

This adds about 60 fashion, shoes, bags, watches, sunglasses, jewelry and beauty products with descriptions, 3-4 photos
each (loaded from DummyJSON's CDN), brands, ratings and customer reviews. Re-running it only replaces what it imported
before. DummyJSON has **no colour variants**, so those items have sizes only; colours work on any product that has them
(see "Relaxed Sweatshirt" in the seed, or add colours in the admin product form: `Name | #hex | image paths`).

Product pages include: image gallery with hover-zoom and a full-screen zoom viewer (click to enlarge, click again to
zoom, arrow keys / Esc), colour swatches that swap the photos, sizes, ratings and reviews, and a details table.

## How the store works

- **Guests can shop**: the bag is kept in the browser and merged into the server cart when the customer signs in or registers. Checkout, wishlist and account need an account.
- **Navigation**: Women, Men, Beauty, Accessories and Sale, with a mega-menu built from the live categories.
- **Catalog**: sidebar filters (category, size, brand, price, on sale), sorting, active-filter chips, pagination, skeleton loading and empty states.
- **Promotions** created in the admin dashboard change prices everywhere automatically and appear on the home page.
- **Admin** (`/admin`, admin role only): dashboard, orders (status updates), products, categories, promotions.
- Payment is **cash on delivery** and delivery is free (no online payment yet, see roadmap).

## Tests

```bash
cd backend
npm run check       # no database needed: routing, auth guards, security headers
npm run test:api    # needs the API running + seeded DB: full shopping flow, stock, permissions
```

## API overview

Base URL: `/api/v1`. Protected routes expect `Authorization: Bearer <token>`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET/PATCH /auth/me` |
| Catalog | `GET /products` (`q, category, gender, size, minPrice, maxPrice, sort, onSale, page, limit`), `GET /products/featured`, `GET /products/:id`, `GET /categories`, `GET /discounts/active` |
| Cart | `GET /cart`, `POST /cart/items`, `PATCH/DELETE /cart/items/:itemId`, `DELETE /cart` |
| Wishlist | `GET /wishlist`, `POST/DELETE /wishlist/:productId` |
| Orders | `POST /orders`, `GET /orders/mine`, `GET /orders/:id`, `POST /orders/:id/cancel` |
| Admin | `POST/PUT/DELETE` on `/products`, `/categories`, `/discounts`; `GET /admin/orders`, `PATCH /admin/orders/:id/status`, `GET /admin/stats`, `GET /admin/users` |

Security notes: prices and stock are always computed server-side at checkout, public sign-up can only create
`customer` accounts, Mongo operators are stripped from input, and login/register are rate limited.

## Roadmap

- [ ] 3D avatar virtual try-on
- [ ] Online payment integration
- [ ] Multi-language support

## License

MIT
