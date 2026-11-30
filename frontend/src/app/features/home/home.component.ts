import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, map, of, shareReplay, startWith } from 'rxjs';
import { ProductService } from 'src/app/core/services/product.service';
import { ImgPipe } from 'src/app/shared/pipes/img.pipe';
import { IconComponent } from 'src/app/shared/ui/icon.component';
import { ProductCardComponent } from 'src/app/shared/ui/product-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, RouterLink, ProductCardComponent, IconComponent, ImgPipe],
  template: `
    <!-- Hero -->
    <section class="hero">
      <img src="assets/banners/hero-women.jpg" alt="" width="1600" height="900" fetchpriority="high" />
      <div class="hero-copy container">
        <p class="eyebrow">New season</p>
        <h1>The Winter Edit</h1>
        <p class="lead">Considered layers, sharp tailoring and everyday essentials.</p>
        <div class="cta">
          <a class="btn btn-white" routerLink="/catalog" [queryParams]="{ gender: 'women' }">Shop women</a>
          <a class="btn btn-white" routerLink="/catalog" [queryParams]="{ gender: 'men' }">Shop men</a>
        </div>
      </div>
    </section>

    <!-- Live promotions from the admin dashboard -->
    <section class="container promos" *ngIf="promos$ | async as promos">
      <a *ngFor="let d of promos" class="promo" routerLink="/catalog" [queryParams]="{ onSale: 'true' }">
        <strong>{{ d.percentage }}% off</strong>
        <span>{{ d.title }}</span>
        <small class="muted">{{ d.description }}</small>
      </a>
    </section>

    <!-- Categories -->
    <section class="section container">
      <div class="section-head"><h2 class="section-title">Shop by category</h2></div>
      <div class="tiles" *ngIf="fashion$ | async as cats; else tilesLoading">
        <a *ngFor="let c of cats" class="tile" routerLink="/catalog" [queryParams]="{ category: c.slug }">
          <img [src]="c.image | img" [alt]="''" loading="lazy" width="400" height="500" />
          <span>{{ c.name }}</span>
        </a>
      </div>
      <ng-template #tilesLoading><div class="tiles"><div class="tile skeleton" *ngFor="let i of [1,2,3,4]"></div></div></ng-template>
    </section>

    <!-- Trending -->
    <section class="section container" style="padding-top:0">
      <div class="section-head">
        <h2 class="section-title">Trending now</h2>
        <a class="btn-text" routerLink="/catalog">View all</a>
      </div>
      <ng-container *ngIf="featured$ | async as f">
        <div class="product-grid" *ngIf="f.state === 'ok'"><app-product-card *ngFor="let p of f.items" [product]="p"></app-product-card></div>
        <div class="product-grid" *ngIf="f.state === 'loading'"><div *ngFor="let i of [1,2,3,4]"><div class="skeleton ph"></div></div></div>
        <div class="empty-state" *ngIf="f.state === 'error'">
          <h2>We couldn't load products</h2><p class="muted">Make sure the API is running (npm run dev in /backend).</p>
          <button class="btn btn-outline" (click)="reload()">Try again</button>
        </div>
      </ng-container>
    </section>

    <!-- Split banners -->
    <section class="container split">
      <a class="banner" routerLink="/catalog" [queryParams]="{ gender: 'men' }">
        <img src="assets/banners/men.jpg" alt="" loading="lazy" width="1600" height="1067" />
        <div><p class="eyebrow">Men</p><h2>Everyday tailoring</h2><span class="btn btn-white btn-sm">Shop men</span></div>
      </a>
      <a class="banner" routerLink="/catalog" [queryParams]="{ group: 'accessories' }">
        <img src="assets/banners/accessories.jpg" alt="" loading="lazy" width="1600" height="900" />
        <div><p class="eyebrow">Accessories</p><h2>Finish the look</h2><span class="btn btn-white btn-sm">Shop accessories</span></div>
      </a>
    </section>

    <!-- Beauty -->
    <section class="section container">
      <div class="section-head"><h2 class="section-title">Beauty</h2><a class="btn-text" routerLink="/catalog" [queryParams]="{ group: 'beauty' }">Shop all beauty</a></div>
      <div class="tiles three" *ngIf="beauty$ | async as cats">
        <a *ngFor="let c of cats" class="tile wide" routerLink="/catalog" [queryParams]="{ group: 'beauty', category: c.slug }">
          <img [src]="c.image | img" alt="" loading="lazy" width="500" height="500" /><span>{{ c.name }}</span>
        </a>
      </div>
    </section>

    <!-- Editorial -->
    <section class="editorial">
      <img src="assets/banners/editorial.jpg" alt="" loading="lazy" width="1600" height="900" />
      <div class="container"><p class="eyebrow">Editorial</p><h2>Details that make the outfit</h2>
        <a class="btn btn-white" routerLink="/catalog" [queryParams]="{ group: 'accessories' }">Discover</a></div>
    </section>

    <!-- Benefits -->
    <section class="container benefits">
      <div><app-icon name="truck" [size]="28"></app-icon><h3>Free delivery</h3><p class="muted">On every order, straight to your door.</p></div>
      <div><app-icon name="returns" [size]="28"></app-icon><h3>Easy returns</h3><p class="muted">30 days to change your mind.</p></div>
      <div><app-icon name="shield" [size]="28"></app-icon><h3>Pay on delivery</h3><p class="muted">Only pay when your order arrives.</p></div>
    </section>`,
  styles: [`
    .hero { position: relative; min-height: min(78vh, 700px); display: grid; align-items: end; color: #fff; overflow: hidden; background: #ddd; }
    .hero img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .hero::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,.6)); }
    .hero-copy { position: relative; z-index: 1; padding-block: 0 clamp(32px, 6vw, 72px); display: grid; gap: 12px; justify-items: start; }
    .eyebrow { font-size: 12px; letter-spacing: .24em; text-transform: uppercase; }
    h1 { font-size: clamp(34px, 6vw, 72px); font-weight: 500; letter-spacing: .06em; text-transform: uppercase; line-height: 1.05; }
    .lead { max-width: 460px; font-size: 15px; }
    .cta { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 8px; }
    .promos { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-top: 24px; }
    .promo { border: 1px solid var(--line); padding: 16px 20px; display: grid; gap: 2px; transition: border-color .2s; }
    .promo:hover { border-color: var(--ink); } .promo strong { color: var(--sale); font-size: 18px; }
    .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
    .tiles.three { grid-template-columns: repeat(3, 1fr); }
    .tile { position: relative; aspect-ratio: 4 / 5; overflow: hidden; background: var(--soft); display: block; }
    .tile.wide { aspect-ratio: 1; }
    .tile img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s var(--ease); }
    .tile:hover img { transform: scale(1.05); }
    .tile span { position: absolute; left: 0; right: 0; bottom: 0; padding: 40px 16px 16px; color: #fff; font-size: 13px; letter-spacing: .16em; text-transform: uppercase; background: linear-gradient(transparent, rgba(0,0,0,.55)); }
    .ph { aspect-ratio: 4 / 5; }
    .split { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 8px; }
    .banner { position: relative; display: block; min-height: 480px; overflow: hidden; color: #fff; background: #222; }
    .banner img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .8s var(--ease); }
    .banner:hover img { transform: scale(1.04); }
    .banner div { position: absolute; left: 0; right: 0; bottom: 0; padding: 32px; display: grid; gap: 10px; justify-items: start; background: linear-gradient(transparent, rgba(0,0,0,.6)); }
    .banner h2, .editorial h2 { font-size: clamp(22px, 3vw, 34px); font-weight: 500; letter-spacing: .08em; text-transform: uppercase; }
    .editorial { position: relative; margin-top: 56px; min-height: 420px; display: grid; align-items: center; color: #fff; overflow: hidden; }
    .editorial img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .editorial::after { content: ""; position: absolute; inset: 0; background: rgba(0,0,0,.45); }
    .editorial .container { position: relative; z-index: 1; display: grid; gap: 14px; justify-items: start; }
    .benefits { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; padding-block: 56px 8px; text-align: center; }
    .benefits div { display: grid; gap: 6px; justify-items: center; }
    .benefits h3 { font-size: 13px; letter-spacing: .14em; text-transform: uppercase; }
    @media (max-width: 800px) { .split { grid-template-columns: 1fr; } .banner { min-height: 360px; } .tiles { grid-template-columns: repeat(2, 1fr); } .tiles.three { grid-template-columns: repeat(2, 1fr); } .benefits { grid-template-columns: 1fr; } }
  `],
})
export class HomeComponent {
  private products = inject(ProductService);
  private cats$ = this.products.categories().pipe(catchError(() => of([])), shareReplay(1));
  fashion$ = this.cats$.pipe(map((c) => c.filter((x) => x.group !== 'beauty')));
  beauty$ = this.cats$.pipe(map((c) => c.filter((x) => x.group === 'beauty')));
  promos$ = this.products.promotions().pipe(map((d) => (d.length ? d : null)), catchError(() => of(null)));
  featured$ = this.load();

  private load() {
    return this.products.featured().pipe(
      map((items) => ({ state: 'ok' as const, items })),
      catchError(() => of({ state: 'error' as const, items: [] })),
      startWith({ state: 'loading' as const, items: [] }),
    );
  }
  reload() { this.featured$ = this.load(); }
}
