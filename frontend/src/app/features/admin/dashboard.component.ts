import { KeyValuePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminStats } from 'src/app/core/models';
import { AdminService } from 'src/app/core/services/admin.service';
import { errMsg } from 'src/app/core/utils/http';
import { MoneyPipe } from 'src/app/shared/pipes/money.pipe';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [NgIf, NgFor, KeyValuePipe, RouterLink, MoneyPipe],
  template: `
    <h1 class="page-title">Dashboard</h1>
    <p class="form-error" *ngIf="error" style="margin-top:16px">{{ error }}</p>
    <p class="muted" *ngIf="!s && !error">Loading…</p>
    <ng-container *ngIf="s">
      <div class="cards">
        <div class="stat"><span class="muted">Revenue</span><strong>{{ s.revenue | money }}</strong></div>
        <div class="stat"><span class="muted">Orders</span><strong>{{ s.orders }}</strong></div>
        <div class="stat"><span class="muted">Products</span><strong>{{ s.products }}</strong></div>
        <div class="stat"><span class="muted">Customers</span><strong>{{ s.customers }}</strong></div>
      </div>
      <div class="two">
        <section><h2>Orders by status</h2>
          <p class="muted" *ngIf="!(s.ordersByStatus | keyvalue).length">No orders yet.</p>
          <ul><li *ngFor="let e of s.ordersByStatus | keyvalue"><span class="status" [class]="'status ' + e.key">{{ e.key }}</span><strong>{{ e.value }}</strong></li></ul>
          <a class="btn-text" routerLink="/admin/orders">Manage orders</a></section>
        <section><h2>Low stock (5 or fewer)</h2>
          <p class="muted" *ngIf="!s.lowStock.length">All products are well stocked.</p>
          <ul><li *ngFor="let p of s.lowStock"><span>{{ p.name }}</span><strong [style.color]="p.stock ? 'var(--warn)' : 'var(--sale)'">{{ p.stock ? p.stock + ' left' : 'Sold out' }}</strong></li></ul>
          <a class="btn-text" routerLink="/admin/products">Manage products</a></section>
      </div>
    </ng-container>`,
  styles: [`
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin: 24px 0 32px; }
    .stat { border: 1px solid var(--line); padding: 20px; display: grid; gap: 6px; } .stat strong { font-size: 26px; font-weight: 500; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; } section { display: grid; gap: 12px; align-content: start; }
    h2 { font-size: 12px; letter-spacing: .14em; text-transform: uppercase; } li { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--line); }
    @media (max-width: 800px) { .two { grid-template-columns: 1fr; } }
  `],
})
export class DashboardComponent implements OnInit {
  private api = inject(AdminService);
  s?: AdminStats; error = '';
  ngOnInit(): void { this.api.stats().subscribe({ next: (s) => (this.s = s), error: (e) => (this.error = errMsg(e)) }); }
}
