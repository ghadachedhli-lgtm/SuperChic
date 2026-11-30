import { NgFor, NgIf } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { Subscription, catchError, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { Category, Facets, Pagination, Product } from 'src/app/core/models';
import { ProductService } from 'src/app/core/services/product.service';
import { errMsg } from 'src/app/core/utils/http';
import { MoneyPipe } from 'src/app/shared/pipes/money.pipe';
import { IconComponent } from 'src/app/shared/ui/icon.component';
import { PaginationComponent } from 'src/app/shared/ui/pagination.component';
import { ProductCardComponent } from 'src/app/shared/ui/product-card.component';

const csv = (v?: string) => (v ? v.split(',').filter(Boolean) : []);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const SCOPE = ['q', 'gender', 'group', 'onSale', 'category'];

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, RouterLink, ProductCardComponent, PaginationComponent, IconComponent, MoneyPipe],
  template: `
    <div class="container">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a routerLink="/">Home</a>
        <ng-container *ngIf="section as s"><a routerLink="/catalog" [queryParams]="s.params">{{ s.label }}</a></ng-container>
        <span>{{ heading }}</span>
      </nav>

      <header class="top">
        <div><h1 class="page-title">{{ heading }}</h1>
          <p class="muted" *ngIf="pagination && !loading">{{ pagination.total }} {{ pagination.total === 1 ? 'item' : 'items' }}</p></div>
        <div class="tools">
          <button class="btn btn-outline btn-sm filter-btn" (click)="filtersOpen = true"><app-icon name="filter" [size]="16"></app-icon> Filters</button>
          <label class="sort"><span class="sr-only">Sort by</span>
            <select class="select" [ngModel]="params['sort'] || 'newest'" (ngModelChange)="nav({ sort: $event === 'newest' ? null : $event })">
              <option *ngFor="let s of sorts" [value]="s.value">{{ s.label }}</option>
            </select></label>
        </div>
      </header>

      <div class="chips" *ngIf="chips.length">
        <button class="chip" *ngFor="let c of chips" (click)="c.remove()">{{ c.label }} <app-icon name="close" [size]="12"></app-icon></button>
        <button class="btn-text" (click)="clearAll()">Clear all</button>
      </div>

      <div class="layout">
        <aside class="sidebar" [class.open]="filtersOpen" aria-label="Filters">
          <div class="side-head"><strong>Filters</strong><button class="icon-btn" aria-label="Close filters" (click)="filtersOpen = false"><app-icon name="close"></app-icon></button></div>
          <div class="side-body">
            <ng-container *ngIf="facets as f">
              <details open *ngIf="f.categories.length > 1">
                <summary>Category</summary>
                <ul class="list">
                  <li><a routerLink="/catalog" [queryParams]="{ category: null, page: null }" queryParamsHandling="merge" [class.on]="!params['category']">All</a></li>
                  <li *ngFor="let c of f.categories"><a routerLink="/catalog" [queryParams]="{ category: c.slug, page: null }" queryParamsHandling="merge" [class.on]="params['category'] === c.slug">{{ c.name }} <span class="muted">({{ c.count }})</span></a></li>
                </ul>
              </details>
              <details open *ngIf="f.sizes.length > 1 || (f.sizes.length === 1 && f.sizes[0].name !== 'One size')">
                <summary>Size</summary>
                <div class="sizes"><button *ngFor="let s of f.sizes" class="size" [class.on]="has('size', s.name)" (click)="toggle('size', s.name)">{{ s.name }}</button></div>
              </details>
              <details open *ngIf="f.brands.length > 1">
                <summary>Brand</summary>
                <label class="check" *ngFor="let b of f.brands"><input type="checkbox" [checked]="has('brand', b.name)" (change)="toggle('brand', b.name)" /> {{ b.name }} <span class="muted">({{ b.count }})</span></label>
              </details>
              <details open *ngIf="f.price.max > f.price.min">
                <summary>Price</summary>
                <form class="price-row" (ngSubmit)="applyPrice()">
                  <input class="input" type="number" min="0" name="min" [(ngModel)]="minP" [placeholder]="'' + f.price.min" aria-label="Minimum price" />
                  <span>–</span>
                  <input class="input" type="number" min="0" name="max" [(ngModel)]="maxP" [placeholder]="'' + f.price.max" aria-label="Maximum price" />
                  <button class="btn btn-outline btn-sm" type="submit">Go</button>
                </form>
              </details>
            </ng-container>
            <label class="check sale-check"><input type="checkbox" [checked]="params['onSale'] === 'true'" (change)="nav({ onSale: $any($event.target).checked ? 'true' : null })" /> On sale only</label>
          </div>
          <div class="side-foot"><button class="btn btn-primary btn-block" (click)="filtersOpen = false">Show {{ pagination?.total ?? '' }} results</button></div>
        </aside>
        <div class="backdrop" *ngIf="filtersOpen" (click)="filtersOpen = false"></div>

        <section>
          <div class="product-grid" *ngIf="loading"><div *ngFor="let i of skeletons"><div class="skeleton ph"></div><div class="skeleton line"></div><div class="skeleton line short"></div></div></div>

          <div class="empty-state" *ngIf="!loading && error">
            <h2>Something went wrong</h2><p class="muted">{{ error }}</p><button class="btn btn-outline" (click)="reload()">Try again</button>
          </div>
          <div class="empty-state" *ngIf="!loading && !error && !items.length">
            <h2>No results</h2><p class="muted">We couldn't find anything matching your filters.</p>
            <button class="btn btn-primary" (click)="clearAll()">Clear filters</button>
          </div>

          <div class="product-grid" *ngIf="!loading && items.length"><app-product-card *ngFor="let p of items; trackBy: track" [product]="p"></app-product-card></div>
          <app-pagination *ngIf="!loading && pagination" [page]="pagination.page" [pages]="pagination.pages" (pageChange)="goPage($event)"></app-pagination>
        </section>
      </div>
    </div>`,
  styles: [`
    .top { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding-bottom: 20px; flex-wrap: wrap; }
    .tools { display: flex; gap: 8px; align-items: center; } .sort .select { min-height: 40px; min-width: 200px; }
    .filter-btn { display: none; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding-bottom: 16px; }
    .chip { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--ink); padding: 5px 10px; font-size: 12px; }
    .layout { display: grid; grid-template-columns: 240px 1fr; gap: 40px; align-items: start; }
    .sidebar { position: sticky; top: 100px; max-height: calc(100vh - 120px); overflow-y: auto; padding-right: 8px; }
    .side-head, .side-foot, .backdrop { display: none; }
    details { border-bottom: 1px solid var(--line); padding: 14px 0; }
    summary { cursor: pointer; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; font-weight: 600; list-style: none; display: flex; justify-content: space-between; }
    summary::after { content: "+"; } details[open] summary::after { content: "–"; }
    .list { display: grid; gap: 2px; margin-top: 10px; } .list a { display: block; padding: 5px 0; color: #444; } .list a:hover, .list a.on { color: var(--ink); font-weight: 600; }
    .sizes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
    .size { min-width: 44px; height: 38px; border: 1px solid #cfcfcf; padding: 0 10px; font-size: 12px; } .size:hover { border-color: var(--ink); } .size.on { background: var(--ink); color: #fff; border-color: var(--ink); }
    .check { display: flex; gap: 10px; align-items: center; padding: 6px 0; cursor: pointer; } .check input { accent-color: var(--ink); width: 16px; height: 16px; }
    details .check:first-of-type { margin-top: 8px; } .sale-check { margin-top: 14px; color: var(--sale); }
    .price-row { display: flex; gap: 8px; align-items: center; margin-top: 12px; } .price-row .input { min-height: 38px; padding: 0 8px; min-width: 0; }
    .ph { aspect-ratio: 4 / 5; } .line { height: 12px; margin-top: 10px; } .line.short { width: 40%; }
    @media (max-width: 900px) {
      .layout { grid-template-columns: 1fr; } .filter-btn { display: inline-flex; }
      .sidebar { position: fixed; inset: 0 0 0 auto; width: min(92vw, 400px); background: #fff; z-index: 170; max-height: none; padding: 0; display: flex; flex-direction: column; transform: translateX(100%); transition: transform .3s var(--ease); visibility: hidden; }
      .sidebar.open { transform: none; visibility: visible; }
      .side-head { display: flex; justify-content: space-between; align-items: center; padding: 8px 8px 8px 20px; border-bottom: 1px solid var(--line); }
      .side-body { flex: 1; overflow-y: auto; padding: 0 20px 20px; } .side-foot { display: block; padding: 16px 20px; border-top: 1px solid var(--line); }
      .backdrop { display: block; position: fixed; inset: 0; background: rgba(0,0,0,.4); z-index: 160; }
    }
  `],
})
export class CatalogComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private products = inject(ProductService);
  private title = inject(Title);
  private money = new MoneyPipe();
  private subs = new Subscription();

  params: Params = {};
  items: Product[] = [];
  pagination?: Pagination;
  facets: Facets | null = null;
  loading = true;
  error = '';
  filtersOpen = false;
  minP = '';
  maxP = '';
  skeletons = Array.from({ length: 8 });
  sorts = [
    { value: 'newest', label: 'Newest' }, { value: 'price-asc', label: 'Price: low to high' },
    { value: 'price-desc', label: 'Price: high to low' }, { value: 'name', label: 'Name A–Z' },
  ];

  track = (_: number, p: Product) => p._id;

  ngOnInit(): void {
    this.subs.add(this.route.queryParams.pipe(
      tap((p) => { this.params = p; this.minP = p['minPrice'] ?? ''; this.maxP = p['maxPrice'] ?? ''; this.loading = true; this.error = ''; }),
      switchMap((p) => this.products.list({ ...p, limit: 24 }).pipe(catchError((e) => { this.error = errMsg(e); return of(null); }))),
    ).subscribe((r) => {
      this.items = r?.data ?? []; this.pagination = r?.pagination; this.loading = false; this.setTitle();
    }));

    // Filter options depend only on the "scope" (gender, category group, search…), not on brand/size/price.
    this.subs.add(this.route.queryParams.pipe(
      map((p) => Object.fromEntries(SCOPE.filter((k) => p[k]).map((k) => [k, p[k]]))),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      switchMap((scope) => this.products.facets(scope).pipe(catchError(() => of(null)))),
    ).subscribe((f) => { this.facets = f; this.setTitle(); }));
  }
  ngOnDestroy(): void { this.subs.unsubscribe(); }

  // ---- derived view state
  get singleCategory(): Pick<Category, 'name' | 'slug'> | null {
    const slugs = csv(this.params['category']);
    if (slugs.length !== 1) return null;
    return this.facets?.categories.find((c) => c.slug === slugs[0]) ?? { slug: slugs[0], name: cap(slugs[0].replace(/-/g, ' ')) };
  }
  get section(): { label: string; params: Params } | null {
    const p = this.params;
    if (!this.singleCategory && !p['q']) return null;
    if (p['gender']) return { label: cap(p['gender']), params: { gender: p['gender'] } };
    if (p['group'] === 'beauty') return { label: 'Beauty', params: { group: 'beauty' } };
    if (p['group'] === 'accessories') return { label: 'Accessories', params: { group: 'accessories' } };
    return null;
  }
  get heading(): string {
    const p = this.params;
    if (p['q']) return `Results for “${p['q']}”`;
    if (this.singleCategory) return this.singleCategory.name;
    if (p['onSale']) return p['gender'] ? `${cap(p['gender'])} sale` : 'Sale';
    if (p['gender']) return cap(p['gender']);
    if (p['group'] === 'beauty') return 'Beauty';
    if (p['group'] === 'accessories') return 'Accessories';
    return 'All products';
  }
  get chips(): { label: string; remove: () => void }[] {
    const p = this.params; const out: { label: string; remove: () => void }[] = [];
    csv(p['size']).forEach((s) => out.push({ label: `Size ${s}`, remove: () => this.toggle('size', s) }));
    csv(p['brand']).forEach((b) => out.push({ label: b, remove: () => this.toggle('brand', b) }));
    if (p['minPrice'] || p['maxPrice']) {
      const lo = p['minPrice'] ? this.money.transform(+p['minPrice']) : '';
      const hi = p['maxPrice'] ? this.money.transform(+p['maxPrice']) : '';
      out.push({ label: lo && hi ? `${lo} – ${hi}` : lo ? `From ${lo}` : `Up to ${hi}`, remove: () => this.nav({ minPrice: null, maxPrice: null }) });
    }
    if (p['onSale']) out.push({ label: 'On sale', remove: () => this.nav({ onSale: null }) });
    if (p['q']) out.push({ label: `“${p['q']}”`, remove: () => this.nav({ q: null }) });
    return out;
  }

  // ---- actions
  private setTitle() { this.title.setTitle(`${this.heading} — SUPERCHIC`); }
  nav(patch: Params) { this.router.navigate([], { relativeTo: this.route, queryParams: { ...patch, page: null }, queryParamsHandling: 'merge' }); }
  has(key: string, v: string) { return csv(this.params[key]).includes(v); }
  toggle(key: string, v: string) {
    const cur = csv(this.params[key]);
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    this.nav({ [key]: next.length ? next.join(',') : null });
  }
  applyPrice() { this.nav({ minPrice: this.minP || null, maxPrice: this.maxP || null }); this.filtersOpen = false; }
  clearAll() {
    const keep = Object.fromEntries(['gender', 'group', 'category'].filter((k) => this.params[k]).map((k) => [k, this.params[k]]));
    this.router.navigate([], { relativeTo: this.route, queryParams: keep });
  }
  goPage(p: number) { this.router.navigate([], { relativeTo: this.route, queryParams: { page: p > 1 ? p : null }, queryParamsHandling: 'merge' }).then(() => window.scrollTo({ top: 0 })); }
  reload() { this.router.navigate([], { relativeTo: this.route, queryParams: { ...this.params }, onSameUrlNavigation: 'reload' }); }
}
