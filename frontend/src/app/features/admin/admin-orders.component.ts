import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ORDER_STATUSES, Order, OrderStatus } from 'src/app/core/models';
import { AdminService } from 'src/app/core/services/admin.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { errMsg } from 'src/app/core/utils/http';
import { MoneyPipe } from 'src/app/shared/pipes/money.pipe';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, FormsModule, MoneyPipe],
  template: `
    <div class="bar"><h1 class="page-title">Orders</h1>
      <label class="sr-only" for="flt">Filter by status</label>
      <select id="flt" class="select" [(ngModel)]="filter" (ngModelChange)="load()"><option value="">All statuses</option><option *ngFor="let s of statuses" [value]="s">{{ s }}</option></select></div>
    <p class="form-error" *ngIf="error">{{ error }}</p>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr></thead>
      <tbody *ngFor="let o of items">
        <tr>
          <td><strong>#{{ o._id.slice(-6).toUpperCase() }}</strong></td><td>{{ name(o) }}<br /><span class="muted">{{ email(o) }}</span></td><td>{{ o.createdAt | date: 'MMM d, y' }}</td><td>{{ o.total | money }}</td>
          <td><select class="select st" [ngModel]="o.status" (ngModelChange)="setStatus(o, $event)" [disabled]="o.status === 'cancelled'" [attr.aria-label]="'Status of order ' + o._id.slice(-6)"><option *ngFor="let s of statuses" [value]="s">{{ s }}</option></select></td>
          <td><button class="btn-text" (click)="open = open === o._id ? '' : o._id">{{ open === o._id ? 'Hide' : 'Details' }}</button></td>
        </tr>
        <tr *ngIf="open === o._id" class="detail"><td colspan="6">
          <div class="d"><div><strong>Items</strong><p *ngFor="let i of o.items">{{ i.quantity }} × {{ i.name }}<span *ngIf="i.color || (i.size && i.size !== 'One size')"> ({{ i.color }}{{ i.color && i.size && i.size !== 'One size' ? ', ' : '' }}{{ i.size !== 'One size' ? i.size : '' }})</span> — {{ i.unitPrice * i.quantity | money }}</p></div>
            <div><strong>Ship to</strong><p>{{ o.shippingAddress.line1 }}, {{ o.shippingAddress.postalCode }} {{ o.shippingAddress.city }}, {{ o.shippingAddress.country }}<br />{{ o.shippingAddress.phone }}</p><p class="muted">Cash on delivery</p></div></div>
        </td></tr>
      </tbody>
      <tbody *ngIf="!items.length && !loading"><tr><td colspan="6" class="muted">No orders.</td></tr></tbody>
    </table></div>`,
  styles: [`
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; gap: 12px; } .bar .select { width: auto; min-height: 38px; }
    .st { min-height: 34px; width: 140px; text-transform: capitalize; } .detail td { background: var(--soft); } .d { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; font-size: 13px; } .d p { margin-top: 4px; }
    @media (max-width: 700px) { .d { grid-template-columns: 1fr; } }
  `],
})
export class AdminOrdersComponent implements OnInit {
  private api = inject(AdminService);
  private toast = inject(ToastService);
  statuses = ORDER_STATUSES;
  items: Order[] = []; filter: OrderStatus | '' = ''; open = ''; loading = true; error = '';

  ngOnInit(): void { this.load(); }
  load() { this.loading = true; this.api.orders(this.filter).subscribe({ next: (o) => { this.items = o; this.loading = false; }, error: (e) => { this.error = errMsg(e); this.loading = false; } }); }
  name(o: Order) { return typeof o.user === 'object' ? o.user.name : ''; }
  email(o: Order) { return typeof o.user === 'object' ? o.user.email : ''; }
  setStatus(o: Order, status: OrderStatus) {
    if (status === 'cancelled' && !confirm('Cancel this order? Stock will be returned and this cannot be undone.')) { this.load(); return; }
    this.api.setOrderStatus(o._id, status).subscribe({ next: (u) => { o.status = u.status; this.toast.show('Order updated'); }, error: (e) => { this.toast.error(errMsg(e)); this.load(); } });
  }
}
