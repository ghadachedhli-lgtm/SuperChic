import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AdminStats, Category, Discount, Order, OrderStatus, Page, Product } from '../models';

export interface ProductInput {
  name: string; description: string; price: number; category: string; gender: string; brand?: string;
  images: string[]; colors?: { name: string; hex?: string; images: string[] }[]; sizes: string[]; stock: number; featured: boolean;
}
export interface CategoryInput { name: string; group: string; image?: string; description?: string; }
export interface DiscountInput {
  title: string; description?: string; percentage: number; categories: string[];
  startsAt?: string | null; endsAt?: string | null; active: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  stats() { return this.http.get<{ data: AdminStats }>(`${this.api}/admin/stats`).pipe(map((r) => r.data)); }

  products(q: string, page: number) {
    const params: Record<string, string> = { page: String(page), limit: '15', sort: 'newest' };
    if (q) params['q'] = q;
    return this.http.get<Page<Product>>(`${this.api}/products`, { params });
  }
  createProduct(b: ProductInput) { return this.http.post<{ data: Product }>(`${this.api}/products`, b); }
  updateProduct(id: string, b: ProductInput) { return this.http.put<{ data: Product }>(`${this.api}/products/${id}`, b); }
  deleteProduct(id: string) { return this.http.delete(`${this.api}/products/${id}`); }

  categories() { return this.http.get<{ data: Category[] }>(`${this.api}/categories`).pipe(map((r) => r.data)); }
  createCategory(b: CategoryInput) { return this.http.post<{ data: Category }>(`${this.api}/categories`, b); }
  updateCategory(id: string, b: CategoryInput) { return this.http.put<{ data: Category }>(`${this.api}/categories/${id}`, b); }
  deleteCategory(id: string) { return this.http.delete(`${this.api}/categories/${id}`); }

  discounts() { return this.http.get<{ data: Discount[] }>(`${this.api}/discounts`).pipe(map((r) => r.data)); }
  createDiscount(b: DiscountInput) { return this.http.post<{ data: Discount }>(`${this.api}/discounts`, b); }
  updateDiscount(id: string, b: Partial<DiscountInput>) { return this.http.put<{ data: Discount }>(`${this.api}/discounts/${id}`, b); }
  deleteDiscount(id: string) { return this.http.delete(`${this.api}/discounts/${id}`); }

  orders(status?: OrderStatus | '') {
    return this.http.get<{ data: Order[] }>(`${this.api}/admin/orders`, { params: status ? { status } : {} }).pipe(map((r) => r.data));
  }
  setOrderStatus(id: string, status: OrderStatus) {
    return this.http.patch<{ data: Order }>(`${this.api}/admin/orders/${id}/status`, { status }).pipe(map((r) => r.data));
  }
}
