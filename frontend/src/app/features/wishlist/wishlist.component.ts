import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WishlistService } from 'src/app/core/services/wishlist.service';
import { ProductCardComponent } from 'src/app/shared/ui/product-card.component';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, RouterLink, ProductCardComponent],
  template: `
    <div class="container section" *ngIf="wish.items$ | async as items">
      <h1 class="page-title">Wishlist <span class="muted" *ngIf="items.length">({{ items.length }})</span></h1>
      <div class="empty-state" *ngIf="!items.length"><h2>Nothing saved yet</h2><p class="muted">Tap the heart on any product to save it here.</p><a class="btn btn-primary" routerLink="/catalog">Discover</a></div>
      <div class="product-grid" style="margin-top:28px" *ngIf="items.length"><app-product-card *ngFor="let p of items" [product]="p"></app-product-card></div>
    </div>`,
})
export class WishlistComponent { wish = inject(WishlistService); }
