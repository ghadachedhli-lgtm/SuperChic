import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Order, OrderStatus } from '../models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly api = environment.apiUrl;
  constructor(private http: HttpClient) {}

  mine() { return this.http.get<{ data: Order[] }>(`${this.api}/orders/mine`).pipe(map((r) => r.data)); }
  get(id: string) { return this.http.get<{ data: Order }>(`${this.api}/orders/${id}`).pipe(map((r) => r.data)); }
  cancel(id: string) { return this.http.post<{ data: Order }>(`${this.api}/orders/${id}/cancel`, {}).pipe(map((r) => r.data)); }

  // admin
  all(status?: OrderStatus) {
    return this.http.get<{ data: Order[] }>(`${this.api}/admin/orders`, { params: status ? { status } : {} }).pipe(map((r) => r.data));
  }
  setStatus(id: string, status: OrderStatus) {
    return this.http.patch<{ data: Order }>(`${this.api}/admin/orders/${id}/status`, { status }).pipe(map((r) => r.data));
  }
}
