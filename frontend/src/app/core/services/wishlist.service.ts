import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { errMsg } from '../utils/http';
import { Product } from '../models';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

@Injectable({ providedIn: 'root' })
export class WishlistService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private readonly api = `${environment.apiUrl}/wishlist`;
  private readonly subject = new BehaviorSubject<Product[]>([]);
  readonly items$ = this.subject.asObservable();

  private apply = tap<{ data: Product[] }>((r) => this.subject.next(r.data));

  load() { return this.http.get<{ data: Product[] }>(this.api).pipe(this.apply); }
  clear() { this.subject.next([]); }
  has(id: string) { return this.subject.value.some((p) => p._id === id); }

  /** Heart button: signed-out visitors are sent to sign in first (as on Zara/ASOS). */
  toggle(product: Product): void {
    if (!this.auth.isLoggedIn) {
      this.toast.show('Sign in to save items to your wishlist', 'info');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    const saved = this.has(product._id);
    const req = saved
      ? this.http.delete<{ data: Product[] }>(`${this.api}/${product._id}`)
      : this.http.post<{ data: Product[] }>(`${this.api}/${product._id}`, {});
    req.pipe(this.apply).subscribe({
      next: () => this.toast.show(saved ? 'Removed from wishlist' : 'Saved to wishlist'),
      error: (e) => this.toast.error(errMsg(e)),
    });
  }
}
