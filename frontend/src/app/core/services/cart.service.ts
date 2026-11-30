import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, catchError, concatMap, from, map, of, switchMap, tap, toArray } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Cart, CartItem, Order, Product, ShippingAddress } from '../models';
import { AuthService } from './auth.service';

interface GuestLine { product: Product; size?: string; color?: string; quantity: number; }
const KEY = 'superchic.guestCart';
const empty: Cart = { items: [], total: 0 };
const lineId = (productId: string, size?: string, color?: string) => `${productId}:${size ?? ''}:${color ?? ''}`;

/**
 * Shopping bag. Guests keep their bag in localStorage (like real stores);
 * signed-in customers use the server cart, and the guest bag is merged on login.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private readonly api = `${environment.apiUrl}/cart`;
  private readonly subject = new BehaviorSubject<Cart>(this.toCart(this.guestLines()));
  readonly cart$ = this.subject.asObservable();
  readonly count$ = this.cart$.pipe(map((c) => c.items.reduce((n, i) => n + i.quantity, 0)));

  get snapshot(): Cart { return this.subject.value; }

  // ---- guest storage
  private guestLines(): GuestLine[] {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
  }
  private saveGuest(lines: GuestLine[]): void {
    localStorage.setItem(KEY, JSON.stringify(lines));
    this.subject.next(this.toCart(lines));
  }
  private toCart(lines: GuestLine[]): Cart {
    const items: CartItem[] = lines.map((l) => ({
      _id: lineId(l.product._id, l.size, l.color), product: l.product, size: l.size, color: l.color,
      image: l.product.colors?.find((c) => c.name === l.color)?.images?.[0] ?? l.product.images[0],
      quantity: l.quantity, lineTotal: +(l.product.salePrice * l.quantity).toFixed(2),
    }));
    return { items, total: +items.reduce((s, i) => s + i.lineTotal, 0).toFixed(2) };
  }

  private apply = tap<{ data: Cart }>((r) => this.subject.next(r.data));

  // ---- actions
  add(product: Product, size?: string, color?: string, quantity = 1): Observable<unknown> {
    if (this.auth.isLoggedIn) {
      return this.http.post<{ data: Cart }>(`${this.api}/items`, { productId: product._id, size, color, quantity }).pipe(this.apply);
    }
    const lines = this.guestLines();
    const line = lines.find((l) => lineId(l.product._id, l.size, l.color) === lineId(product._id, size, color));
    if (line) line.quantity = Math.min(line.quantity + quantity, 20);
    else lines.push({ product, size, color, quantity: Math.min(quantity, 20) });
    this.saveGuest(lines);
    return of(null);
  }

  setQuantity(item: CartItem, quantity: number): Observable<unknown> {
    if (this.auth.isLoggedIn) return this.http.patch<{ data: Cart }>(`${this.api}/items/${item._id}`, { quantity }).pipe(this.apply);
    this.saveGuest(this.guestLines().map((l) => (lineId(l.product._id, l.size, l.color) === item._id ? { ...l, quantity } : l)));
    return of(null);
  }

  remove(item: CartItem): Observable<unknown> {
    if (this.auth.isLoggedIn) return this.http.delete<{ data: Cart }>(`${this.api}/items/${item._id}`).pipe(this.apply);
    this.saveGuest(this.guestLines().filter((l) => lineId(l.product._id, l.size, l.color) !== item._id));
    return of(null);
  }

  load(): Observable<unknown> { return this.http.get<{ data: Cart }>(this.api).pipe(this.apply); }

  /** After sign-in: push the guest bag to the server cart, then load the server cart. */
  syncAfterLogin(): Observable<unknown> {
    const lines = this.guestLines();
    if (!lines.length) return this.load();
    return from(lines).pipe(
      concatMap((l) => this.http.post(`${this.api}/items`, { productId: l.product._id, size: l.size, color: l.color, quantity: l.quantity }).pipe(catchError(() => of(null)))),
      toArray(),
      tap(() => localStorage.removeItem(KEY)),
      switchMap(() => this.load()),
    );
  }

  onLogout(): void { this.subject.next(this.toCart(this.guestLines())); }

  checkout(shippingAddress: ShippingAddress): Observable<Order> {
    return this.http.post<{ data: Order }>(`${environment.apiUrl}/orders`, { shippingAddress }).pipe(
      tap(() => this.subject.next(empty)),
      map((r) => r.data),
    );
  }
}
