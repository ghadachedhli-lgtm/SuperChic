import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from 'src/app/core/services/toast.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <footer>
      <section class="news">
        <div class="container news-inner">
          <div><h2>Join the list</h2><p>New arrivals, private sales and style notes — straight to your inbox.</p></div>
          <form (ngSubmit)="subscribe()" #f="ngForm">
            <label class="sr-only" for="nl">Email address</label>
            <input id="nl" class="input" type="email" name="email" [(ngModel)]="email" required placeholder="Your email address" />
            <button class="btn btn-white" type="submit" [disabled]="f.invalid">Subscribe</button>
          </form>
        </div>
      </section>
      <div class="container cols">
        <div><h3>Help</h3>
          <a routerLink="/info/delivery">Delivery</a><a routerLink="/info/returns">Returns & refunds</a>
          <a routerLink="/info/size-guide">Size guide</a><a routerLink="/info/contact">Contact us</a></div>
        <div><h3>Shop</h3>
          <a routerLink="/catalog" [queryParams]="{ gender: 'women' }">Women</a><a routerLink="/catalog" [queryParams]="{ gender: 'men' }">Men</a>
          <a routerLink="/catalog" [queryParams]="{ group: 'beauty' }">Beauty</a><a routerLink="/catalog" [queryParams]="{ onSale: 'true' }">Sale</a></div>
        <div><h3>My account</h3>
          <a routerLink="/account">Orders</a><a routerLink="/wishlist">Wishlist</a><a routerLink="/login">Sign in</a></div>
        <div><h3>Payment</h3><p class="muted">Cash on delivery.<br />Free standard delivery on every order.</p></div>
      </div>
      <div class="container legal">
        <span>© {{ year }} SUPERCHIC</span>
        <span><a routerLink="/info/privacy">Privacy</a> · <a routerLink="/info/terms">Terms</a></span>
      </div>
    </footer>`,
  styles: [`
    footer { margin-top: 64px; border-top: 1px solid var(--line); }
    .news { background: var(--ink); color: #fff; }
    .news-inner { display: flex; gap: 32px; justify-content: space-between; align-items: center; padding-block: 40px; flex-wrap: wrap; }
    .news h2 { font-size: 18px; font-weight: 500; letter-spacing: .14em; text-transform: uppercase; margin-bottom: 4px; }
    .news p { color: #bbb; }
    form { display: flex; gap: 8px; flex: 1; max-width: 520px; min-width: 280px; }
    .cols { display: grid; grid-template-columns: repeat(4, 1fr); gap: 32px; padding-block: 48px; }
    h3 { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; margin-bottom: 14px; }
    .cols a { display: block; padding: 4px 0; color: #444; } .cols a:hover { color: var(--ink); text-decoration: underline; }
    .legal { display: flex; justify-content: space-between; padding-block: 20px; border-top: 1px solid var(--line); font-size: 12px; color: var(--muted); }
    @media (max-width: 700px) { .cols { grid-template-columns: 1fr 1fr; } }
  `],
})
export class FooterComponent {
  private toast = inject(ToastService);
  email = '';
  year = new Date().getFullYear();
  subscribe() { this.toast.show('Thanks for subscribing!'); this.email = ''; }
}
