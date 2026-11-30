import { NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { map, tap } from 'rxjs';
import { AsyncPipe } from '@angular/common';

interface Page { title: string; body: string[]; table?: string[][]; }

// Placeholder copy: replace with your real policies before launch.
const PAGES: Record<string, Page> = {
  delivery: { title: 'Delivery', body: ['Delivery is free on every order. We prepare orders within 24 hours and deliver in 2–4 working days.', 'You pay in cash when the courier hands over your parcel, so please keep the exact amount ready.', 'You can follow your order status at any time in My account → Orders.'] },
  returns: { title: 'Returns & refunds', body: ['You can return unworn items with their tags within 30 days of delivery.', 'To start a return, contact us with your order number. Once we receive the items we refund you within 7 days.', 'Beauty products can only be returned if they are unopened and sealed.'] },
  'size-guide': { title: 'Size guide', body: ['Measurements are body measurements in centimetres. If you are between sizes, we recommend sizing up.'], table: [['Size', 'Chest', 'Waist', 'Hips'], ['XS', '80–84', '62–66', '86–90'], ['S', '84–88', '66–70', '90–94'], ['M', '88–92', '70–74', '94–98'], ['L', '92–98', '74–80', '98–104'], ['XL', '98–104', '80–86', '104–110']] },
  contact: { title: 'Contact us', body: ['Questions about an order or a product? Email us at support@superchic.com and we will reply within one working day.'] },
  privacy: { title: 'Privacy policy', body: ['We only collect the information needed to process your orders and manage your account. We never sell your data.', 'You can update or delete your details at any time from My account or by contacting us.'] },
  terms: { title: 'Terms & conditions', body: ['By placing an order you agree to provide accurate delivery details and to pay the order total on delivery.', 'Prices and availability may change without notice. We may cancel an order if an item is unavailable.'] },
};

@Component({
  selector: 'app-info-page',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, RouterLink],
  template: `
    <div class="container narrow" *ngIf="{ p: page$ | async } as v">
      <nav class="breadcrumbs"><a routerLink="/">Home</a><span>{{ v.p?.title || 'Not found' }}</span></nav>
      <ng-container *ngIf="v.p as p; else nf">
        <h1 class="page-title">{{ p.title }}</h1>
        <p *ngFor="let t of p.body">{{ t }}</p>
        <div class="table-wrap" *ngIf="p.table"><table class="table"><thead><tr><th *ngFor="let h of p.table[0]">{{ h }}</th></tr></thead>
          <tbody><tr *ngFor="let r of p.table.slice(1)"><td *ngFor="let c of r">{{ c }}</td></tr></tbody></table></div>
      </ng-container>
      <ng-template #nf><div class="empty-state"><h2>Page not found</h2><a class="btn btn-primary" routerLink="/">Back to home</a></div></ng-template>
    </div>`,
  styles: ['.narrow { max-width: 760px; padding-bottom: 48px; } .narrow > p, .narrow h1 { margin-bottom: 16px; line-height: 1.7; } .narrow h1 { margin-top: 8px; }'],
})
export class InfoPageComponent {
  private title = inject(Title);
  page$ = inject(ActivatedRoute).paramMap.pipe(
    map((p): Page | null => PAGES[p.get('slug') ?? ''] ?? null),
    tap((p) => this.title.setTitle(`${p?.title ?? 'Not found'} — SUPERCHIC`)),
  );
}
