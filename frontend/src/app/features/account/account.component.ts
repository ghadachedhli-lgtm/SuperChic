import { AsyncPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Order } from 'src/app/core/models';
import { AuthService } from 'src/app/core/services/auth.service';
import { OrderService } from 'src/app/core/services/order.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { errMsg } from 'src/app/core/utils/http';
import { MoneyPipe } from 'src/app/shared/pipes/money.pipe';
import { IconComponent } from 'src/app/shared/ui/icon.component';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, DatePipe, FormsModule, RouterLink, MoneyPipe, IconComponent],
  template: `
    <div class="container section">
      <div class="head">
        <div><h1 class="page-title">My account</h1><p class="muted">Signed in as {{ (auth.user$ | async)?.email }}</p></div>
        <div class="head-actions">
          <a class="btn btn-outline btn-sm" routerLink="/admin" *ngIf="auth.isAdmin">Admin dashboard</a>
          <button class="btn btn-outline btn-sm" (click)="logout()"><app-icon name="logout" [size]="16"></app-icon> Sign out</button>
        </div>
      </div>

      <div class="tabs" role="tablist"><button role="tab" [class.on]="tab === 'orders'" (click)="tab = 'orders'">Orders</button><button role="tab" [class.on]="tab === 'details'" (click)="tab = 'details'">My details</button></div>

      <section *ngIf="tab === 'orders'">
        <p class="muted" *ngIf="loading">Loading orders…</p>
        <p class="form-error" *ngIf="error">{{ error }}</p>
        <div class="empty-state" *ngIf="!loading && !error && !orders.length"><h2>No orders yet</h2><p class="muted">When you place an order you can track it here.</p><a class="btn btn-primary" routerLink="/catalog">Start shopping</a></div>
        <div class="table-wrap" *ngIf="orders.length">
          <table class="table">
            <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody><tr *ngFor="let o of orders">
              <td><strong>#{{ short(o._id) }}</strong></td><td>{{ o.createdAt | date: 'mediumDate' }}</td><td>{{ count(o) }}</td><td>{{ o.total | money }}</td>
              <td><span class="status" [class]="'status ' + o.status">{{ o.status }}</span></td>
              <td><a class="btn-text" [routerLink]="['/account/orders', o._id]">View</a></td></tr></tbody>
          </table>
        </div>
      </section>

      <section *ngIf="tab === 'details'">
        <form class="details" (ngSubmit)="save()">
          <div class="form-grid">
            <div class="field full"><label for="n">Full name</label><input id="n" class="input" name="name" [(ngModel)]="name" required /></div>
            <div class="field full"><label for="l1">Address</label><input id="l1" class="input" name="line1" [(ngModel)]="addr.line1" /></div>
            <div class="field"><label for="c">City</label><input id="c" class="input" name="city" [(ngModel)]="addr.city" /></div>
            <div class="field"><label for="z">Postal code</label><input id="z" class="input" name="postalCode" [(ngModel)]="addr.postalCode" /></div>
            <div class="field"><label for="co">Country</label><input id="co" class="input" name="country" [(ngModel)]="addr.country" /></div>
            <div class="field"><label for="p">Phone</label><input id="p" class="input" name="phone" [(ngModel)]="addr.phone" type="tel" /></div>
          </div>
          <button class="btn btn-primary" type="submit" [disabled]="saving">{{ saving ? 'Saving…' : 'Save changes' }}</button>
        </form>
      </section>
    </div>`,
  styles: [`
    .head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; } .head-actions { display: flex; gap: 8px; }
    .tabs { display: flex; gap: 28px; border-bottom: 1px solid var(--line); margin-bottom: 28px; }
    .tabs button { padding: 12px 0; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); border-bottom: 2px solid transparent; margin-bottom: -1px; } .tabs button.on { color: var(--ink); border-color: var(--ink); font-weight: 600; }
    .details { display: grid; gap: 24px; max-width: 640px; }
  `],
})
export class AccountComponent implements OnInit {
  auth = inject(AuthService);
  private orderApi = inject(OrderService);
  private router = inject(Router);
  private toast = inject(ToastService);

  tab: 'orders' | 'details' = 'orders';
  orders: Order[] = [];
  loading = true; error = ''; saving = false;
  name = '';
  addr = { line1: '', city: '', postalCode: '', country: '', phone: '' };

  ngOnInit(): void {
    this.name = this.auth.user?.name ?? '';
    Object.assign(this.addr, this.auth.user?.address ?? {});
    this.orderApi.mine().subscribe({ next: (o) => { this.orders = o; this.loading = false; }, error: (e) => { this.error = errMsg(e); this.loading = false; } });
  }
  short = (id: string) => id.slice(-6).toUpperCase();
  count = (o: Order) => o.items.reduce((n, i) => n + i.quantity, 0);
  save() {
    this.saving = true;
    this.auth.updateProfile({ name: this.name, address: { ...this.addr } }).subscribe({
      next: () => { this.saving = false; this.toast.show('Details saved'); },
      error: (e) => { this.saving = false; this.toast.error(errMsg(e)); },
    });
  }
  logout() { this.auth.logout(); this.router.navigate(['/']); }
}
