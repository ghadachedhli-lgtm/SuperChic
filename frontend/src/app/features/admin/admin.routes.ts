import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      { path: '', pathMatch: 'full', title: 'Dashboard — Admin', loadComponent: () => import('./dashboard.component').then((m) => m.DashboardComponent) },
      { path: 'products', title: 'Products — Admin', loadComponent: () => import('./admin-products.component').then((m) => m.AdminProductsComponent) },
      { path: 'categories', title: 'Categories — Admin', loadComponent: () => import('./admin-categories.component').then((m) => m.AdminCategoriesComponent) },
      { path: 'discounts', title: 'Promotions — Admin', loadComponent: () => import('./admin-discounts.component').then((m) => m.AdminDiscountsComponent) },
      { path: 'orders', title: 'Orders — Admin', loadComponent: () => import('./admin-orders.component').then((m) => m.AdminOrdersComponent) },
    ],
  },
];
