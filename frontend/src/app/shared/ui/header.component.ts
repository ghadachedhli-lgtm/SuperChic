import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, HostListener, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Category } from 'src/app/core/models';
import { AuthService } from 'src/app/core/services/auth.service';
import { CartService } from 'src/app/core/services/cart.service';
import { ProductService } from 'src/app/core/services/product.service';
import { UiService } from 'src/app/core/services/ui.service';
import { WishlistService } from 'src/app/core/services/wishlist.service';
import { IconComponent } from './icon.component';

type Menu = 'women' | 'men' | 'beauty';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, RouterLink, IconComponent],
  template: `
    <div class="promo" *ngIf="promo$ | async as p">
      <a routerLink="/catalog" [queryParams]="{ onSale: 'true' }"><strong>{{ p.title }}</strong> — {{ p.description }}</a>
    </div>
    <header class="header" (mouseleave)="open = null">
      <div class="bar container">
        <button class="icon-btn burger" aria-label="Open menu" (click)="ui.openMenu()"><app-icon name="menu"></app-icon></button>

        <nav class="nav" aria-label="Main">
          <a *ngFor="let m of menuKeys" [routerLink]="'/catalog'" [queryParams]="params(m)" (mouseenter)="open = m" (focus)="open = m" (click)="open = null">{{ labels[m] }}</a>
          <a routerLink="/catalog" [queryParams]="{ group: 'accessories' }" (mouseenter)="open = null">Accessories</a>
          <a routerLink="/catalog" [queryParams]="{ onSale: 'true' }" class="sale" (mouseenter)="open = null">Sale</a>
        </nav>

        <a routerLink="/" class="logo" aria-label="SuperChic home">SUPERCHIC</a>

        <div class="actions">
          <a *ngIf="auth.isAdmin" routerLink="/admin" class="admin-link">Admin</a>
          <button class="icon-btn" aria-label="Search" (click)="ui.openSearch()"><app-icon name="search"></app-icon></button>
          <a class="icon-btn" [routerLink]="(auth.user$ | async) ? '/account' : '/login'" aria-label="Account"><app-icon name="user"></app-icon></a>
          <a class="icon-btn hide-sm" routerLink="/wishlist" aria-label="Wishlist">
            <app-icon name="heart"></app-icon><span class="dot" *ngIf="(wish.items$ | async)?.length"></span>
          </a>
          <button class="icon-btn" aria-label="Open bag" (click)="ui.openCart()">
            <app-icon name="bag"></app-icon><span class="count" *ngIf="(cart.count$ | async) as n">{{ n }}</span>
          </button>
        </div>
      </div>

      <div class="mega" *ngIf="open as key" (mouseenter)="open = key">
        <div class="container mega-inner">
          <div class="col">
            <h3>Shop {{ labels[key] }}</h3>
            <a [routerLink]="'/catalog'" [queryParams]="params(key)" (click)="open = null">View all</a>
            <a routerLink="/catalog" [queryParams]="sale(key)" class="sale" (click)="open = null">Sale</a>
          </div>
          <div class="col">
            <h3>Categories</h3>
            <a *ngFor="let c of menus[key]" routerLink="/catalog" [queryParams]="params(key, c.slug)" (click)="open = null">{{ c.name }}</a>
          </div>
        </div>
      </div>
    </header>

    <!-- mobile menu -->
    <div class="backdrop" *ngIf="ui.menuOpen$ | async" (click)="ui.closeAll()"></div>
    <aside class="drawer" [class.open]="ui.menuOpen$ | async" aria-label="Menu">
      <div class="drawer-head"><strong>SUPERCHIC</strong><button class="icon-btn" aria-label="Close menu" (click)="ui.closeAll()"><app-icon name="close"></app-icon></button></div>
      <div class="drawer-body">
        <ng-container *ngFor="let m of menuKeys">
          <button class="acc" (click)="mobile = mobile === m ? null : m">{{ labels[m] }}<app-icon [name]="mobile === m ? 'up' : 'down'" [size]="18"></app-icon></button>
          <div class="acc-panel" *ngIf="mobile === m">
            <a [routerLink]="'/catalog'" [queryParams]="params(m)" (click)="ui.closeAll()">View all</a>
            <a *ngFor="let c of menus[m]" routerLink="/catalog" [queryParams]="params(m, c.slug)" (click)="ui.closeAll()">{{ c.name }}</a>
          </div>
        </ng-container>
        <a class="row" routerLink="/catalog" [queryParams]="{ group: 'accessories' }" (click)="ui.closeAll()">Accessories</a>
        <a class="row sale" routerLink="/catalog" [queryParams]="{ onSale: 'true' }" (click)="ui.closeAll()">Sale</a>
        <hr />
        <a class="row small" routerLink="/wishlist" (click)="ui.closeAll()">Wishlist</a>
        <a class="row small" [routerLink]="(auth.user$ | async) ? '/account' : '/login'" (click)="ui.closeAll()">{{ (auth.user$ | async) ? 'My account' : 'Sign in / Register' }}</a>
        <a class="row small" *ngIf="auth.isAdmin" routerLink="/admin" (click)="ui.closeAll()">Admin dashboard</a>
      </div>
    </aside>`,
  styles: [`
    :host { display: block; position: sticky; top: 0; z-index: 100; }
    .promo { background: var(--ink); color: #fff; text-align: center; font-size: 12px; letter-spacing: .06em; padding: 8px 12px; }
    .promo a:hover { text-decoration: underline; }
    .header { background: #fff; border-bottom: 1px solid var(--line); position: relative; }
    .bar { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; height: 64px; }
    .logo { font-size: 22px; font-weight: 600; letter-spacing: .36em; padding-left: .36em; }
    .nav { display: flex; gap: 28px; font-size: 12px; font-weight: 500; letter-spacing: .14em; text-transform: uppercase; height: 100%; align-items: stretch; }
    .nav a { display: flex; align-items: center; border-bottom: 2px solid transparent; }
    .nav a:hover { border-color: var(--ink); }
    .sale { color: var(--sale); }
    .actions { display: flex; justify-content: flex-end; align-items: center; gap: 2px; }
    .admin-link { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; border: 1px solid var(--ink); padding: 4px 10px; margin-right: 8px; }
    .count { position: absolute; top: 4px; right: 2px; min-width: 17px; height: 17px; border-radius: 9px; background: var(--ink); color: #fff; font-size: 10px; display: grid; place-items: center; padding: 0 4px; }
    .dot { position: absolute; top: 9px; right: 8px; width: 7px; height: 7px; border-radius: 50%; background: var(--sale); }
    .burger { display: none; justify-self: start; }
    .mega { position: absolute; left: 0; right: 0; top: 100%; background: #fff; border-bottom: 1px solid var(--line); box-shadow: 0 12px 24px rgba(0,0,0,.06); animation: in .15s var(--ease); }
    @keyframes in { from { opacity: 0; transform: translateY(-4px); } }
    .mega-inner { display: flex; gap: 96px; padding-block: 28px 36px; }
    .col { display: grid; gap: 10px; align-content: start; min-width: 180px; }
    .col h3 { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); font-weight: 500; margin-bottom: 4px; }
    .col a { font-size: 14px; } .col a:hover { text-decoration: underline; text-underline-offset: 3px; }
    .backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.4); z-index: 150; }
    .drawer { position: fixed; top: 0; bottom: 0; left: 0; width: min(88vw, 380px); background: #fff; z-index: 160; transform: translateX(-100%); transition: transform .3s var(--ease); display: flex; flex-direction: column; }
    .drawer.open { transform: none; }
    .drawer-head { display: flex; justify-content: space-between; align-items: center; padding: 8px 8px 8px 20px; border-bottom: 1px solid var(--line); letter-spacing: .3em; }
    .drawer-body { overflow-y: auto; padding: 8px 20px 32px; display: grid; align-content: start; }
    .acc, .row { display: flex; justify-content: space-between; align-items: center; padding: 16px 0; font-size: 15px; letter-spacing: .1em; text-transform: uppercase; border-bottom: 1px solid var(--line); text-align: left; }
    .row.small { text-transform: none; letter-spacing: 0; font-size: 14px; border: 0; padding: 10px 0; }
    .acc-panel { display: grid; padding: 4px 0 12px 12px; } .acc-panel a { padding: 9px 0; color: #444; }
    hr { border: 0; border-top: 1px solid var(--line); margin: 12px 0; width: 100%; }
    @media (max-width: 960px) {
      .nav { display: none; } .burger { display: inline-flex; } .logo { font-size: 18px; } .hide-sm { display: none; }
      .bar { height: 56px; }
    }
  `],
})
export class HeaderComponent implements OnInit {
  auth = inject(AuthService);
  cart = inject(CartService);
  wish = inject(WishlistService);
  ui = inject(UiService);
  private products = inject(ProductService);

  menuKeys: Menu[] = ['women', 'men', 'beauty'];
  labels: Record<Menu, string> = { women: 'Women', men: 'Men', beauty: 'Beauty' };
  menus: Record<Menu, Category[]> = { women: [], men: [], beauty: [] };
  open: Menu | null = null;
  mobile: Menu | null = null;
  promo$ = this.products.promotions().pipe(map((d) => d[0] ?? null), catchError(() => of(null)));

  ngOnInit(): void {
    this.products.facets({ gender: 'women' }).subscribe({ next: (f) => (this.menus.women = f.categories), error: () => undefined });
    this.products.facets({ gender: 'men' }).subscribe({ next: (f) => (this.menus.men = f.categories), error: () => undefined });
    this.products.facets({ group: 'beauty' }).subscribe({ next: (f) => (this.menus.beauty = f.categories), error: () => undefined });
  }

  params(menu: Menu, category?: string): Record<string, string> {
    const base: Record<string, string> = menu === 'beauty' ? { group: 'beauty' } : { gender: menu };
    return category ? { ...base, category } : base;
  }
  sale(menu: Menu): Record<string, string> { return { ...this.params(menu), onSale: 'true' }; }

  @HostListener('document:keydown.escape') onEsc() { this.open = null; this.ui.closeAll(); }
}
