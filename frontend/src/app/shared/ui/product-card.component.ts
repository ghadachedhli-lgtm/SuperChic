import { AsyncPipe, DecimalPipe, NgIf } from '@angular/common';
import { Component, Input, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Product } from 'src/app/core/models';
import { WishlistService } from 'src/app/core/services/wishlist.service';
import { ImgPipe } from '../pipes/img.pipe';
import { MoneyPipe } from '../pipes/money.pipe';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [NgIf, AsyncPipe, DecimalPipe, RouterLink, IconComponent, MoneyPipe, ImgPipe],
  template: `
    <article class="card">
      <a class="media" [routerLink]="['/product', product._id]" [attr.aria-label]="product.name">
        <img [src]="product.images[0] | img" [alt]="product.name" loading="lazy" width="400" height="500" />
        <span class="badges">
          <span class="badge sale" *ngIf="product.discountPercent && product.stock">-{{ product.discountPercent }}%</span>
          <span class="badge dark" *ngIf="product.stock > 0 && product.stock <= 5">Low stock</span>
        </span>
        <span class="sold" *ngIf="!product.stock">Sold out</span>
      </a>
      <button class="heart" type="button" (click)="wish.toggle(product)" [attr.aria-pressed]="saved$ | async" [attr.aria-label]="(saved$ | async) ? 'Remove from wishlist' : 'Add to wishlist'">
        <app-icon name="heart" [size]="20" [filled]="(saved$ | async) === true"></app-icon>
      </button>
      <a class="meta" [routerLink]="['/product', product._id]">
        <span class="brand" *ngIf="product.brand">{{ product.brand }}</span>
        <span class="name">{{ product.name }}</span>
        <span class="rate" *ngIf="product.reviewCount">★ {{ product.rating | number: '1.1-1' }} <span class="muted">({{ product.reviewCount }})</span></span>
        <span class="price">
          <span class="now" [class.sale]="product.discountPercent">{{ product.salePrice | money }}</span>
          <span class="was" *ngIf="product.discountPercent">{{ product.price | money }}</span>
        </span>
      </a>
    </article>`,
  styles: [`
    .card { position: relative; }
    .media { display: block; position: relative; aspect-ratio: 4 / 5; background: var(--soft); overflow: hidden; }
    .media img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s var(--ease); }
    .card:hover .media img { transform: scale(1.04); }
    .badges { position: absolute; left: 8px; top: 8px; display: flex; gap: 4px; flex-wrap: wrap; }
    .sold { position: absolute; inset: auto 0 0 0; background: rgba(255,255,255,.9); text-align: center; padding: 8px; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; }
    .heart { position: absolute; right: 4px; top: 4px; width: 40px; height: 40px; display: grid; place-items: center; color: var(--ink); }
    .heart[aria-pressed="true"] { color: var(--sale); }
    .meta { display: grid; gap: 2px; padding-top: 10px; font-size: 13px; }
    .brand { font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
    .rate { font-size: 12px; }
    .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `],
})
export class ProductCardComponent {
  @Input() product!: Product;
  wish = inject(WishlistService);
  get saved$() { return this.wish.items$.pipe(map((items) => items.some((p) => p._id === this.product._id))); }
}
