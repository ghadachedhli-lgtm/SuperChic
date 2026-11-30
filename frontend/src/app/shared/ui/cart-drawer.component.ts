import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartItem } from 'src/app/core/models';
import { CartService } from 'src/app/core/services/cart.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { UiService } from 'src/app/core/services/ui.service';
import { errMsg } from 'src/app/core/utils/http';
import { ImgPipe } from '../pipes/img.pipe';
import { MoneyPipe } from '../pipes/money.pipe';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, RouterLink, IconComponent, MoneyPipe, ImgPipe],
  template: `
    <div class="backdrop" *ngIf="ui.cartOpen$ | async" (click)="ui.closeAll()"></div>
    <aside class="drawer" [class.open]="ui.cartOpen$ | async" aria-label="Shopping bag" [attr.aria-hidden]="(ui.cartOpen$ | async) ? null : 'true'">
      <div class="head"><h2>Bag ({{ cart.count$ | async }})</h2><button class="icon-btn" aria-label="Close bag" (click)="ui.closeAll()"><app-icon name="close"></app-icon></button></div>
      <ng-container *ngIf="cart.cart$ | async as c">
        <div class="empty" *ngIf="!c.items.length">
          <p>Your bag is empty.</p>
          <a class="btn btn-primary" routerLink="/catalog" (click)="ui.closeAll()">Continue shopping</a>
        </div>
        <ul class="items" *ngIf="c.items.length">
          <li *ngFor="let i of c.items; trackBy: track">
            <a [routerLink]="['/product', i.product._id]" (click)="ui.closeAll()"><img [src]="(i.image || i.product.images[0]) | img" [alt]="i.product.name" width="80" height="100" /></a>
            <div class="info">
              <a [routerLink]="['/product', i.product._id]" (click)="ui.closeAll()" class="name">{{ i.product.name }}</a>
              <span class="muted" *ngIf="i.color">Colour: {{ i.color }}</span>
              <span class="muted" *ngIf="i.size && i.size !== 'One size'">Size {{ i.size }}</span>
              <span class="price"><span class="now" [class.sale]="i.product.discountPercent">{{ i.product.salePrice | money }}</span><span class="was" *ngIf="i.product.discountPercent">{{ i.product.price | money }}</span></span>
              <div class="qty">
                <button aria-label="Decrease" (click)="qty(i, i.quantity - 1)" [disabled]="i.quantity <= 1"><app-icon name="minus" [size]="14"></app-icon></button>
                <span>{{ i.quantity }}</span>
                <button aria-label="Increase" (click)="qty(i, i.quantity + 1)" [disabled]="i.quantity >= 20"><app-icon name="plus" [size]="14"></app-icon></button>
                <button class="rm" (click)="remove(i)">Remove</button>
              </div>
            </div>
          </li>
        </ul>
        <div class="foot" *ngIf="c.items.length">
          <div class="total"><span>Subtotal</span><strong>{{ c.total | money }}</strong></div>
          <p class="muted">Free delivery · Pay on delivery</p>
          <a class="btn btn-primary btn-block" routerLink="/checkout" (click)="ui.closeAll()">Checkout</a>
          <a class="btn btn-outline btn-block" routerLink="/cart" (click)="ui.closeAll()">View bag</a>
        </div>
      </ng-container>
    </aside>`,
  styles: [`
    .backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.4); z-index: 150; }
    .drawer { position: fixed; top: 0; bottom: 0; right: 0; width: min(100vw, 440px); background: #fff; z-index: 160; transform: translateX(100%); transition: transform .3s var(--ease); display: flex; flex-direction: column; visibility: hidden; }
    .drawer.open { transform: none; visibility: visible; }
    .head { display: flex; justify-content: space-between; align-items: center; padding: 8px 8px 8px 24px; border-bottom: 1px solid var(--line); }
    h2 { font-size: 14px; letter-spacing: .14em; text-transform: uppercase; font-weight: 600; }
    .empty { padding: 48px 24px; display: grid; gap: 16px; justify-items: start; }
    .items { flex: 1; overflow-y: auto; padding: 8px 24px; }
    li { display: grid; grid-template-columns: 80px 1fr; gap: 16px; padding: 16px 0; border-bottom: 1px solid var(--line); }
    li img { width: 80px; height: 100px; object-fit: cover; background: var(--soft); }
    .info { display: grid; gap: 4px; align-content: start; font-size: 13px; }
    .name { font-weight: 500; }
    .qty { display: flex; align-items: center; gap: 10px; margin-top: 6px; }
    .qty > button:not(.rm) { width: 28px; height: 28px; border: 1px solid var(--line); display: grid; place-items: center; }
    .qty button[disabled] { opacity: .35; cursor: default; }
    .rm { margin-left: auto; font-size: 12px; text-decoration: underline; color: var(--muted); }
    .foot { border-top: 1px solid var(--line); padding: 16px 24px 24px; display: grid; gap: 10px; }
    .total { display: flex; justify-content: space-between; font-size: 15px; }
  `],
})
export class CartDrawerComponent {
  cart = inject(CartService);
  ui = inject(UiService);
  private toast = inject(ToastService);
  track = (_: number, i: CartItem) => i._id;
  qty(i: CartItem, n: number) { this.cart.setQuantity(i, n).subscribe({ error: (e) => this.toast.error(errMsg(e)) }); }
  remove(i: CartItem) { this.cart.remove(i).subscribe({ error: (e) => this.toast.error(errMsg(e)) }); }
}
