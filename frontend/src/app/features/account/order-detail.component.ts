import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Order } from 'src/app/core/models';
import { OrderService } from 'src/app/core/services/order.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { errMsg } from 'src/app/core/utils/http';
import { ImgPipe } from 'src/app/shared/pipes/img.pipe';
import { MoneyPipe } from 'src/app/shared/pipes/money.pipe';
import { IconComponent } from 'src/app/shared/ui/icon.component';

const STEPS = ['pending', 'confirmed', 'shipped', 'delivered'] as const;

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, RouterLink, MoneyPipe, ImgPipe, IconComponent],
  template: `
    <div class="container section">
      <nav class="breadcrumbs"><a routerLink="/account">My account</a><span>Order</span></nav>
      <p class="muted" *ngIf="loading">Loading…</p>
      <div class="empty-state" *ngIf="!loading && !order"><h2>Order not found</h2><a class="btn btn-primary" routerLink="/account">Back to my account</a></div>

      <ng-container *ngIf="order as o">
        <div class="thanks" *ngIf="placed"><app-icon name="check"></app-icon><div><strong>Thank you, your order is placed.</strong><br />You'll pay {{ o.total | money }} in cash on delivery.</div></div>

        <div class="head"><div><h1 class="page-title">Order #{{ o._id.slice(-6).toUpperCase() }}</h1><p class="muted">Placed {{ o.createdAt | date: 'medium' }}</p></div>
          <span class="status" [class]="'status ' + o.status">{{ o.status }}</span></div>

        <ol class="track" *ngIf="o.status !== 'cancelled'">
          <li *ngFor="let s of steps; let i = index" [class.done]="i <= stepIndex(o)"><span class="dot">{{ i <= stepIndex(o) ? '✓' : i + 1 }}</span>{{ s }}</li>
        </ol>
        <p class="form-error" *ngIf="o.status === 'cancelled'">This order was cancelled.</p>

        <div class="grid">
          <ul class="items">
            <li *ngFor="let i of o.items"><img [src]="i.image | img" [alt]="i.name" width="72" height="90" />
              <span class="t"><a [routerLink]="['/product', i.product]">{{ i.name }}</a><span class="muted" *ngIf="i.color">Colour: {{ i.color }}</span><span class="muted" *ngIf="i.size && i.size !== 'One size'">Size {{ i.size }}</span><span class="muted">Qty {{ i.quantity }}</span></span>
              <span>{{ i.unitPrice * i.quantity | money }}</span></li>
          </ul>
          <aside class="side">
            <h2>Delivery address</h2>
            <p>{{ o.shippingAddress.line1 }}<br />{{ o.shippingAddress.postalCode }} {{ o.shippingAddress.city }}<br />{{ o.shippingAddress.country }}<br /><span class="muted">{{ o.shippingAddress.phone }}</span></p>
            <h2>Payment</h2><p>Cash on delivery</p>
            <div class="total"><span>Total</span><strong>{{ o.total | money }}</strong></div>
            <button class="btn btn-outline btn-block" *ngIf="o.status === 'pending'" [disabled]="busy" (click)="cancel(o)">Cancel order</button>
          </aside>
        </div>
      </ng-container>
    </div>`,
  styles: [`
    .thanks { display: flex; gap: 14px; align-items: center; background: #e6f4ea; color: var(--ok); padding: 18px 20px; margin-bottom: 24px; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 28px; }
    .track { display: grid; grid-template-columns: repeat(4, 1fr); margin-bottom: 36px; }
    .track li { display: grid; justify-items: center; gap: 8px; font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); position: relative; }
    .track li:not(:last-child)::after { content: ""; position: absolute; top: 15px; left: 50%; width: 100%; height: 2px; background: var(--line); }
    .track li.done { color: var(--ink); } .track li.done:not(:last-child)::after { background: var(--ink); }
    .dot { width: 32px; height: 32px; border-radius: 50%; border: 2px solid var(--line); background: #fff; display: grid; place-items: center; position: relative; z-index: 1; font-size: 12px; }
    .done .dot { background: var(--ink); color: #fff; border-color: var(--ink); }
    .grid { display: grid; grid-template-columns: 1fr 340px; gap: 48px; align-items: start; }
    .items li { display: grid; grid-template-columns: 72px 1fr auto; gap: 16px; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--line); } .items img { width: 72px; height: 90px; object-fit: cover; background: var(--soft); }
    .t { display: grid; font-size: 13px; } .side { background: var(--soft); padding: 24px; display: grid; gap: 10px; }
    .side h2 { font-size: 12px; letter-spacing: .14em; text-transform: uppercase; margin-top: 6px; } .total { display: flex; justify-content: space-between; padding-top: 12px; border-top: 1px solid #ddd; font-size: 16px; }
    @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } .track li { font-size: 10px; } }
  `],
})
export class OrderDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(OrderService);
  private toast = inject(ToastService);
  steps = STEPS;
  order: Order | null = null;
  loading = true; busy = false;
  placed = this.route.snapshot.queryParamMap.has('placed');

  ngOnInit(): void {
    this.api.get(this.route.snapshot.paramMap.get('id') ?? '').subscribe({ next: (o) => { this.order = o; this.loading = false; }, error: () => (this.loading = false) });
  }
  stepIndex(o: Order) { return STEPS.indexOf(o.status as (typeof STEPS)[number]); }
  cancel(o: Order) {
    if (!confirm('Cancel this order?')) return;
    this.busy = true;
    this.api.cancel(o._id).subscribe({ next: (x) => { this.order = x; this.busy = false; this.toast.show('Order cancelled'); }, error: (e) => { this.busy = false; this.toast.error(errMsg(e)); } });
  }
}
