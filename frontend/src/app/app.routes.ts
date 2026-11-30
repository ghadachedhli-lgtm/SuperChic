import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', title: 'SUPERCHIC — Fashion & Beauty', loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent) },
  { path: 'catalog', loadComponent: () => import('./features/catalog/catalog.component').then((m) => m.CatalogComponent) },
  { path: 'product/:id', loadComponent: () => import('./features/product/product-page.component').then((m) => m.ProductPageComponent) },
  { path: 'cart', title: 'Your bag — SUPERCHIC', loadComponent: () => import('./features/cart/cart-page.component').then((m) => m.CartPageComponent) },
  { path: 'checkout', title: 'Checkout — SUPERCHIC', canActivate: [authGuard], loadComponent: () => import('./features/checkout/checkout.component').then((m) => m.CheckoutComponent) },
  { path: 'login', title: 'Sign in — SUPERCHIC', data: { mode: 'login' }, loadComponent: () => import('./features/auth/auth.component').then((m) => m.AuthComponent) },
  { path: 'register', title: 'Create account — SUPERCHIC', data: { mode: 'register' }, loadComponent: () => import('./features/auth/auth.component').then((m) => m.AuthComponent) },
  { path: 'wishlist', title: 'Wishlist — SUPERCHIC', canActivate: [authGuard], loadComponent: () => import('./features/wishlist/wishlist.component').then((m) => m.WishlistComponent) },
  { path: 'account', title: 'My account — SUPERCHIC', canActivate: [authGuard], loadComponent: () => import('./features/account/account.component').then((m) => m.AccountComponent) },
  { path: 'account/orders/:id', title: 'Order — SUPERCHIC', canActivate: [authGuard], loadComponent: () => import('./features/account/order-detail.component').then((m) => m.OrderDetailComponent) },
  { path: 'info/:slug', loadComponent: () => import('./features/static/info-page.component').then((m) => m.InfoPageComponent) },
  { path: 'admin', canActivate: [adminGuard], loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES) },
  { path: '**', title: 'Page not found — SUPERCHIC', loadComponent: () => import('./features/static/not-found.component').then((m) => m.NotFoundComponent) },
];
