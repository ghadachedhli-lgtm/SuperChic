import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartItem } from 'src/app/core/models';
import { AuthService } from 'src/app/core/services/auth.service';
import { CartService } from 'src/app/core/services/cart.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { errMsg } from 'src/app/core/utils/http';
import { ImgPipe } from 'src/app/shared/pipes/img.pipe';
import { MoneyPipe } from 'src/app/shared/pipes/money.pipe';
import { IconComponent } from 'src/app/shared/ui/icon.component';

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, RouterLink, IconComponent, MoneyPipe, ImgPipe],
  template: `
    <div class="container section" *ngIf="cart.cart$ | async as c">
      <h1 class="page-title">Your bag <span class="muted" *ngIf="c.items.length">({{ count(c.items) }})</span></h1>

      <div class="empty-state" *ngIf="!c.items.length">
        <h2>Your bag is empty</h2><p class="muted">Add something you love and it will show up here.</p>
        <a class="btn btn-primary" routerLink="/catalog">Continue shopping</a>
      </div>

      <div class="layout" *ngIf="c.items.length">
        <ul class="items">
          <li *ngFor="let i of c.items; trackBy: track">
            <a [routerLink]="['/product', i.product._id]"><img [src]="(i.image || i.product.images[0]) | img" [alt]="i.product.name" width="110" height="138" /></a>
            <div class="info">
              <a [routerLink]="['/product', i.product._id]" class="name">{{ i.product.name }}</a>
              <span class="muted" *ngIf="i.color">Colour: {{ i.color }}</span>
              <span class="muted" *ngIf="i.size && i.size !== 'One size'">Size: {{ i.size }}</span>
              <span class="price"><span class="now" [class.sale]="i.product.discountPercent">{{ i.product.salePrice | money }}</span><span class="was" *ngIf="i.product.discountPercent">{{ i.product.price | money }}</span></span>
              <div class="qty">
                <button aria-label="Decrease quantity" (click)="qty(i, i.quantity - 1)" [disabled]="i.quantity <= 1"><app-icon name="minus" [size]="14"></app-icon></button>
                <span>{{ i.quantity }}</span>
                <button aria-label="Increase quantity" (click)="qty(i, i.quantity + 1)" [disabled]="i.quantity >= 20"><app-icon name="plus" [size]="14"></app-icon></button>
              </div>
            </div>
            <div class="right"><strong>{{ i.lineTotal | money }}</strong><button class="btn-text muted" (click)="remove(i)">Remove</button></div>
          </li>
        </ul>

        <aside class="summary">
          <h2>Order summary</h2>
          <div class="line"><span>Subtotal</span><span>{{ c.total | money }}</span></div>
          <div class="line"><span>Delivery</span><span>Free</span></div>
          <div class="line total"><span>Total</span><span>{{ c.total | money }}</span></div>
          <a class="btn btn-primary btn-block" routerLink="/checkout">Checkout</a>
          <p class="muted small" *ngIf="!auth.isLoggedIn">You'll be asked to sign in or create an account. Your bag is kept.</p>
          <p class="muted small"><app-icon name="shield" [size]="14"></app-icon> Pay on delivery · Free returns within 30 days</p>
          <a class="btn-text" routerLink="/catalog">Continue shopping</a>
        </aside>
      </div>
    </div>`,
  styles: [`
    .layout { display: grid; grid-template-columns: 1fr 380px; gap: 48px; align-items: start; margin-top: 24px; }
    li { display: grid; grid-template-columns: 110px 1fr auto; gap: 20px; padding: 20px 0; border-bottom: 1px solid var(--line); }
    li:first-child { border-top: 1px solid var(--line); }
    li img { width: 110px; height: 138px; object-fit: cover; background: var(--soft); }
    .info { display: grid; gap: 6px; align-content: start; } .name { font-weight: 500; }
    .qty { display: flex; align-items: center; gap: 14px; margin-top: 8px; }
    .qty button { width: 32px; height: 32px; border: 1px solid var(--line); display: grid; place-items: center; } .qty button[disabled] { opacity: .35; cursor: default; }
    .right { display: grid; align-content: space-between; justify-items: end; }
    .summary { background: var(--soft); padding: 28px; display: grid; gap: 14px; position: sticky; top: 100px; }
    .summary h2 { font-size: 14px; letter-spacing: .14em; text-transform: uppercase; }
    .line { display: flex; justify-content: space-between; } .line.total { font-weight: 600; font-size: 16px; padding-top: 14px; border-top: 1px solid #ddd; }
    .small { font-size: 12px; display: flex; gap: 6px; align-items: center; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .summary { position: static; } li { grid-template-columns: 90px 1fr; } .right { grid-column: 2; grid-auto-flow: column; justify-content: space-between; } li img { width: 90px; height: 113px; } }
  `],
})
export class CartPageComponent {
  cart = inject(CartService);
  auth = inject(AuthService);
  private toast = inject(ToastService);
  track = (_: number, i: CartItem) => i._id;
  count = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
  qty(i: CartItem, n: number) { this.cart.setQuantity(i, n).subscribe({ error: (e) => this.toast.error(errMsg(e)) }); }
  remove(i: CartItem) { this.cart.remove(i).subscribe({ error: (e) => this.toast.error(errMsg(e)) }); }
}
