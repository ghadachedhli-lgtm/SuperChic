import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Category, Discount, Facets, Page, Product, ProductQuery } from '../models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  private params(query: object): HttpParams {
    let params = new HttpParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) params = params.set(k, String(v));
    });
    return params;
  }

  list(query: ProductQuery = {}) { return this.http.get<Page<Product>>(`${this.api}/products`, { params: this.params(query) }); }
  facets(query: ProductQuery = {}) { return this.http.get<{ data: Facets }>(`${this.api}/products/facets`, { params: this.params(query) }).pipe(map((r) => r.data)); }
  featured() { return this.http.get<{ data: Product[] }>(`${this.api}/products/featured`).pipe(map((r) => r.data)); }
  get(id: string) { return this.http.get<{ data: Product; related: Product[] }>(`${this.api}/products/${id}`); }
  categories() { return this.http.get<{ data: Category[] }>(`${this.api}/categories`).pipe(map((r) => r.data)); }
  promotions() { return this.http.get<{ data: Discount[] }>(`${this.api}/discounts/active`).pipe(map((r) => r.data)); }
}
