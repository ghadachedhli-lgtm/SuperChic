import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="container shell">
      <nav class="side" aria-label="Admin">
        <h2>Admin</h2>
        <a routerLink="/admin" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">Dashboard</a>
        <a routerLink="/admin/orders" routerLinkActive="on">Orders</a>
        <a routerLink="/admin/products" routerLinkActive="on">Products</a>
        <a routerLink="/admin/categories" routerLinkActive="on">Categories</a>
        <a routerLink="/admin/discounts" routerLinkActive="on">Promotions</a>
        <a routerLink="/" class="back">← Back to store</a>
      </nav>
      <section class="content"><router-outlet></router-outlet></section>
    </div>`,
  styles: [`
    .shell { display: grid; grid-template-columns: 200px 1fr; gap: 40px; padding-block: 32px 64px; align-items: start; }
    .side { display: grid; gap: 2px; position: sticky; top: 100px; } .side h2 { font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: var(--muted); margin-bottom: 8px; }
    .side a { padding: 10px 12px; font-size: 14px; border-left: 2px solid transparent; } .side a:hover { background: var(--soft); } .side a.on { border-color: var(--ink); font-weight: 600; background: var(--soft); }
    .back { margin-top: 16px; color: var(--muted); }
    .content { min-width: 0; }
    @media (max-width: 800px) { .shell { grid-template-columns: 1fr; gap: 16px; } .side { grid-auto-flow: column; overflow-x: auto; position: static; } .side h2, .back { display: none; } .side a { white-space: nowrap; border-left: 0; border-bottom: 2px solid transparent; } .side a.on { border-color: var(--ink); } }
  `],
})
export class AdminShellComponent {}
