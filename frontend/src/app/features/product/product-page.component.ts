import { AsyncPipe, DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { ColorVariant, Product } from 'src/app/core/models';
import { CartService } from 'src/app/core/services/cart.service';
import { ProductService } from 'src/app/core/services/product.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { UiService } from 'src/app/core/services/ui.service';
import { WishlistService } from 'src/app/core/services/wishlist.service';
import { errMsg } from 'src/app/core/utils/http';
import { ImgPipe } from 'src/app/shared/pipes/img.pipe';
import { MoneyPipe } from 'src/app/shared/pipes/money.pipe';
import { GalleryComponent } from 'src/app/shared/ui/gallery.component';
import { IconComponent } from 'src/app/shared/ui/icon.component';
import { ProductCardComponent } from 'src/app/shared/ui/product-card.component';

const LETTER_SIZES = /^(XXS|XS|S|M|L|XL|XXL)$/;

@Component({
  selector: 'app-product-page',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, DatePipe, DecimalPipe, RouterLink, ProductCardComponent, GalleryComponent, IconComponent, MoneyPipe, ImgPipe],
  template: `
    <div class="container">
      <div class="skeleton-page" *ngIf="loading"><div class="skeleton big"></div><div><div class="skeleton line"></div><div class="skeleton line short"></div></div></div>

      <div class="empty-state" *ngIf="!loading && !product">
        <h2>Product not found</h2><p class="muted">It may have been removed or the link is incorrect.</p>
        <a class="btn btn-primary" routerLink="/catalog">Continue shopping</a>
      </div>

      <ng-container *ngIf="product as p">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a routerLink="/">Home</a>
          <a routerLink="/catalog" [queryParams]="{ category: p.category.slug }">{{ p.category.name }}</a>
          <span>{{ p.name }}</span>
        </nav>

        <div class="pdp">
          <div class="media">
            <app-gallery [images]="gallery" [alt]="p.name + (color ? ' – ' + color : '')"></app-gallery>
            <span class="badge sale" *ngIf="p.discountPercent && p.stock">-{{ p.discountPercent }}%</span>
          </div>

          <div class="info">
            <p class="brand" *ngIf="p.brand">{{ p.brand }}</p>
            <h1>{{ p.name }}</h1>
            <a class="rating" *ngIf="p.reviewCount" href="#reviews" (click)="openReviews($event)">
              <span class="stars" aria-hidden="true">{{ stars(p.rating) }}</span>
              <span>{{ p.rating | number: '1.1-1' }} · {{ p.reviewCount }} {{ p.reviewCount === 1 ? 'review' : 'reviews' }}</span>
            </a>
            <p class="price big">
              <span class="now" [class.sale]="p.discountPercent">{{ p.salePrice | money }}</span>
              <span class="was" *ngIf="p.discountPercent">{{ p.price | money }}</span>
              <span class="off" *ngIf="p.discountPercent">-{{ p.discountPercent }}%</span>
            </p>

            <div class="block" *ngIf="p.colors?.length">
              <div class="row"><span class="label">Colour: <strong>{{ color }}</strong></span></div>
              <div class="swatches" role="radiogroup" aria-label="Colour">
                <button *ngFor="let c of p.colors" class="swatch" role="radio" [attr.aria-checked]="color === c.name" [attr.aria-label]="c.name" [title]="c.name" [class.on]="color === c.name" (click)="pickColor(c)">
                  <img [src]="c.images[0] | img" alt="" width="52" height="65" /><span class="dotc" *ngIf="!c.images.length" [style.background]="c.hex"></span>
                </button>
              </div>
            </div>

            <div class="block" *ngIf="needsSize">
              <div class="row"><span class="label">Size</span><a *ngIf="letterSizes" routerLink="/info/size-guide" class="btn-text">Size guide</a></div>
              <div class="sizes" role="radiogroup" aria-label="Size">
                <button *ngFor="let s of p.sizes" class="size" role="radio" [attr.aria-checked]="size === s" [class.on]="size === s" [disabled]="!p.stock" (click)="size = s; sizeError = false">{{ s }}</button>
              </div>
              <p class="error-text" *ngIf="sizeError">Please select a size.</p>
            </div>

            <p class="stock low" *ngIf="p.stock > 0 && p.stock <= 5">Only {{ p.stock }} left in stock</p>
            <p class="stock out" *ngIf="!p.stock">Sold out</p>

            <div class="buy">
              <button class="btn btn-primary" [disabled]="!p.stock" (click)="add()">{{ p.stock ? 'Add to bag' : 'Sold out' }}</button>
              <button class="btn btn-outline heart" (click)="wish.toggle(p)" [attr.aria-pressed]="saved$ | async" aria-label="Add to wishlist">
                <app-icon name="heart" [size]="20" [filled]="(saved$ | async) === true"></app-icon>
              </button>
            </div>

            <ul class="perks">
              <li><app-icon name="truck" [size]="18"></app-icon> Free delivery · 2–4 working days</li>
              <li><app-icon name="returns" [size]="18"></app-icon> Free returns within 30 days</li>
              <li><app-icon name="shield" [size]="18"></app-icon> Pay on delivery</li>
            </ul>

            <details open><summary>Description</summary><p>{{ p.description }}</p></details>
            <details><summary>Product details</summary>
              <dl>
                <dt>Category</dt><dd>{{ p.category.name }}</dd>
                <dt>For</dt><dd>{{ p.gender === 'unisex' ? 'Everyone' : (p.gender === 'women' ? 'Women' : 'Men') }}</dd>
                <ng-container *ngFor="let d of p.details"><dt>{{ d.label }}</dt><dd>{{ d.value }}</dd></ng-container>
              </dl>
              <p class="tags" *ngIf="p.tags?.length"><span *ngFor="let t of p.tags">{{ t }}</span></p>
            </details>
            <details><summary>Delivery & returns</summary>
              <p>Orders are prepared within 24 hours and delivered in 2–4 working days. Payment is taken in cash when your order arrives. You can return unworn items within 30 days. <a routerLink="/info/returns" class="btn-text">Learn more</a></p></details>
          </div>
        </div>

        <section id="reviews" class="reviews" *ngIf="p.reviews?.length">
          <div class="section-head"><h2 class="section-title">Reviews</h2><span class="muted">{{ stars(p.rating) }} {{ p.rating | number: '1.1-1' }} out of 5</span></div>
          <ul><li *ngFor="let r of p.reviews">
            <div class="who"><strong>{{ r.name }}</strong><span class="muted">{{ r.date | date: 'mediumDate' }}</span></div>
            <span class="stars" [attr.aria-label]="r.rating + ' out of 5'">{{ stars(r.rating) }}</span><p>{{ r.comment }}</p></li></ul>
        </section>

        <section class="section" *ngIf="related.length">
          <div class="section-head"><h2 class="section-title">You may also like</h2></div>
          <div class="product-grid"><app-product-card *ngFor="let r of related" [product]="r"></app-product-card></div>
        </section>
      </ng-container>
    </div>`,
  styles: [`
    .pdp { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 64px); align-items: start; }
    .media { position: relative; } .media .badge { position: absolute; left: 84px; top: 12px; z-index: 1; pointer-events: none; }
    .info { position: sticky; top: 96px; display: grid; gap: 16px; }
    .brand { font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
    h1 { font-size: clamp(20px, 2.4vw, 28px); font-weight: 500; letter-spacing: .04em; }
    .rating { display: inline-flex; gap: 10px; align-items: center; font-size: 13px; width: fit-content; } .rating:hover span:last-child { text-decoration: underline; }
    .stars { color: var(--ink); letter-spacing: 2px; }
    .price.big { font-size: 20px; }
    .row { display: flex; justify-content: space-between; margin-bottom: 10px; }
    .swatches { display: flex; flex-wrap: wrap; gap: 8px; }
    .swatch { position: relative; width: 56px; border: 1px solid transparent; padding: 2px; } .swatch img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; background: var(--soft); }
    .swatch:hover { border-color: #aaa; } .swatch.on { border-color: var(--ink); }
    .sizes { display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 8px; }
    .size { height: 46px; border: 1px solid #cfcfcf; font-size: 13px; } .size:hover:not([disabled]) { border-color: var(--ink); } .size.on { background: var(--ink); color: #fff; border-color: var(--ink); } .size[disabled] { opacity: .4; }
    .stock { font-size: 13px; } .stock.low { color: var(--warn); } .stock.out { color: var(--sale); font-weight: 600; }
    .buy { display: grid; grid-template-columns: 1fr 56px; gap: 8px; } .heart { padding: 0; } .heart[aria-pressed="true"] { color: var(--sale); }
    .perks { display: grid; gap: 8px; font-size: 13px; padding: 14px 0; border-block: 1px solid var(--line); } .perks li { display: flex; gap: 10px; align-items: center; }
    details { border-bottom: 1px solid var(--line); padding: 14px 0; } summary { cursor: pointer; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; font-weight: 600; list-style: none; display: flex; justify-content: space-between; }
    summary::after { content: "+"; } details[open] summary::after { content: "–"; } details p { margin-top: 10px; color: #444; line-height: 1.7; }
    dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 20px; margin: 12px 0 0; color: #444; } dt { color: var(--muted); } dd { margin: 0; }
    .tags { display: flex; flex-wrap: wrap; gap: 6px; } .tags span { background: var(--soft); padding: 3px 10px; font-size: 12px; text-transform: capitalize; }
    .reviews { margin-top: 56px; max-width: 760px; } .reviews li { padding: 18px 0; border-bottom: 1px solid var(--line); display: grid; gap: 4px; } .who { display: flex; gap: 12px; align-items: baseline; }
    .skeleton-page { display: grid; grid-template-columns: 1.25fr 1fr; gap: 48px; padding-top: 32px; } .big { aspect-ratio: 4 / 5; } .line { height: 16px; margin-bottom: 12px; } .line.short { width: 40%; }
    @media (max-width: 900px) { .pdp, .skeleton-page { grid-template-columns: 1fr; } .info { position: static; } .media .badge { left: 12px; } }
  `],
})
export class ProductPageComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private products = inject(ProductService);
  private cart = inject(CartService);
  private ui = inject(UiService);
  private toast = inject(ToastService);
  private title = inject(Title);
  wish = inject(WishlistService);

  product: Product | null = null;
  related: Product[] = [];
  gallery: string[] = [];
  loading = true;
  size?: string;
  color?: string;
  sizeError = false;

  get saved$() { return this.wish.items$.pipe(map((l) => !!this.product && l.some((p) => p._id === this.product?._id))); }
  get needsSize() { const s = this.product?.sizes ?? []; return s.length > 1 || (s.length === 1 && s[0] !== 'One size'); }
  get letterSizes() { return (this.product?.sizes ?? []).some((s) => LETTER_SIZES.test(s)); }
  stars(n = 0): string { const k = Math.round(n); return '★'.repeat(k) + '☆'.repeat(5 - k); }

  ngOnInit(): void {
    this.route.paramMap.pipe(
      map((p) => p.get('id') ?? ''),
      tap(() => { this.loading = true; this.product = null; this.size = undefined; this.color = undefined; this.sizeError = false; this.gallery = []; }),
      switchMap((id) => this.products.get(id).pipe(catchError(() => of(null)))),
    ).subscribe((r) => {
      this.loading = false;
      this.product = r?.data ?? null;
      this.related = r?.related ?? [];
      const p = this.product;
      if (!p) return;
      this.title.setTitle(`${p.name} — SUPERCHIC`);
      if (p.sizes.length === 1) this.size = p.sizes[0];
      if (p.colors?.length) this.pickColor(p.colors[0]); else this.gallery = p.images;
    });
  }

  pickColor(c: ColorVariant): void {
    this.color = c.name;
    this.gallery = c.images.length ? c.images : this.product?.images ?? [];
  }

  openReviews(e: Event): void { e.preventDefault(); document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }); }

  add(): void {
    const p = this.product;
    if (!p || !p.stock) return;
    if (this.needsSize && !this.size) { this.sizeError = true; return; }
    this.cart.add(p, this.size, this.color).subscribe({ next: () => this.ui.openCart(), error: (e) => this.toast.error(errMsg(e)) });
  }
}
