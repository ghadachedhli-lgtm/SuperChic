import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Cart } from 'src/app/core/models';
import { AuthService } from 'src/app/core/services/auth.service';
import { CartService } from 'src/app/core/services/cart.service';
import { errMsg } from 'src/app/core/utils/http';
import { ImgPipe } from 'src/app/shared/pipes/img.pipe';
import { MoneyPipe } from 'src/app/shared/pipes/money.pipe';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, FormsModule, RouterLink, MoneyPipe, ImgPipe],
  template: `
    <div class="container section">
      <h1 class="page-title">Checkout</h1>

      <p class="muted" *ngIf="loading" style="margin-top:24px">Loading your bag…</p>

      <div class="empty-state" *ngIf="!loading && !(cart.cart$ | async)?.items?.length">
        <h2>Your bag is empty</h2><a class="btn btn-primary" routerLink="/catalog">Continue shopping</a>
      </div>

      <div class="layout" *ngIf="!loading && (cart.cart$ | async) as c">
        <form *ngIf="c.items.length" #f="ngForm" (ngSubmit)="place(f.valid, c)" novalidate>
          <h2>Delivery address</h2>
          <div class="form-grid">
            <div class="field full"><label for="line1">Address</label>
              <input id="line1" class="input" name="line1" [(ngModel)]="a.line1" required autocomplete="street-address" [class.invalid]="submitted && !a.line1" />
              <span class="error-text" *ngIf="submitted && !a.line1">Enter your address.</span></div>
            <div class="field"><label for="city">City</label>
              <input id="city" class="input" name="city" [(ngModel)]="a.city" required autocomplete="address-level2" [class.invalid]="submitted && !a.city" />
              <span class="error-text" *ngIf="submitted && !a.city">Enter your city.</span></div>
            <div class="field"><label for="zip">Postal code</label>
              <input id="zip" class="input" name="postalCode" [(ngModel)]="a.postalCode" autocomplete="postal-code" /></div>
            <div class="field"><label for="country">Country</label>
              <input id="country" class="input" name="country" [(ngModel)]="a.country" required autocomplete="country-name" [class.invalid]="submitted && !a.country" />
              <span class="error-text" *ngIf="submitted && !a.country">Enter your country.</span></div>
            <div class="field"><label for="phone">Phone (for the courier)</label>
              <input id="phone" class="input" name="phone" [(ngModel)]="a.phone" type="tel" autocomplete="tel" /></div>
          </div>

          <h2>Payment</h2>
          <label class="pay"><input type="radio" checked disabled /> <span><strong>Cash on delivery</strong><br /><span class="muted">Pay in cash when your order arrives.</span></span></label>

          <p class="form-error" *ngIf="error" role="alert">{{ error }}</p>
          <button class="btn btn-primary btn-block" type="submit" [disabled]="busy">{{ busy ? 'Placing order…' : 'Place order · ' + (c.total | money) }}</button>
        </form>

        <aside class="summary" *ngIf="c.items.length">
          <h2>Your order</h2>
          <ul>
            <li *ngFor="let i of c.items"><img [src]="(i.image || i.product.images[0]) | img" [alt]="i.product.name" width="56" height="70" />
              <span class="t">{{ i.product.name }}<span class="muted" *ngIf="i.color">Colour: {{ i.color }}</span>
              <span class="muted" *ngIf="i.size && i.size !== 'One size'">Size {{ i.size }}</span><span class="muted">Qty {{ i.quantity }}</span></span>
              <span>{{ i.lineTotal | money }}</span></li>
          </ul>
          <div class="line"><span>Delivery</span><span>Free</span></div>
          <div class="line total"><span>Total</span><span>{{ c.total | money }}</span></div>
          <a class="btn-text" routerLink="/cart">Edit bag</a>
        </aside>
      </div>
    </div>`,
  styles: [`
    .layout { display: grid; grid-template-columns: 1fr 400px; gap: 56px; align-items: start; margin-top: 24px; }
    form { display: grid; gap: 20px; } h2 { font-size: 13px; letter-spacing: .14em; text-transform: uppercase; margin-top: 8px; }
    .pay { display: flex; gap: 12px; padding: 16px; border: 1px solid var(--ink); align-items: flex-start; }
    .summary { background: var(--soft); padding: 28px; display: grid; gap: 14px; position: sticky; top: 100px; }
    .summary ul { display: grid; gap: 12px; } .summary li { display: grid; grid-template-columns: 56px 1fr auto; gap: 12px; align-items: center; font-size: 13px; }
    .summary img { width: 56px; height: 70px; object-fit: cover; } .t { display: grid; }
    .line { display: flex; justify-content: space-between; } .line.total { font-weight: 600; font-size: 16px; padding-top: 14px; border-top: 1px solid #ddd; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .summary { position: static; order: -1; } }
  `],
})
export class CheckoutComponent implements OnInit {
  cart = inject(CartService);
  private auth = inject(AuthService);
  private router = inject(Router);

  a = { line1: '', city: '', postalCode: '', country: '', phone: '' };
  loading = true;
  busy = false;
  submitted = false;
  error = '';

  ngOnInit(): void {
    Object.assign(this.a, this.auth.user?.address ?? {});
    this.cart.load().subscribe({ next: () => (this.loading = false), error: () => (this.loading = false) });
  }

  place(valid: boolean | null, c: Cart): void {
    this.submitted = true; this.error = '';
    if (!valid || !this.a.line1 || !this.a.city || !this.a.country || !c.items.length) return;
    this.busy = true;
    this.cart.checkout({ ...this.a }).subscribe({
      next: (order) => {
        if (!this.auth.user?.address?.line1) this.auth.updateProfile({ address: { ...this.a } }).subscribe({ error: () => undefined });
        this.router.navigate(['/account/orders', order._id], { queryParams: { placed: 1 } });
      },
      error: (e) => { this.busy = false; this.error = errMsg(e); this.cart.load().subscribe({ error: () => undefined }); },
    });
  }
}
