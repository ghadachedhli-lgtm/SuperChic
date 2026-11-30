import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { distinctUntilChanged } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { CartService } from './core/services/cart.service';
import { WishlistService } from './core/services/wishlist.service';
import { CartDrawerComponent } from './shared/ui/cart-drawer.component';
import { FooterComponent } from './shared/ui/footer.component';
import { HeaderComponent } from './shared/ui/header.component';
import { SearchOverlayComponent } from './shared/ui/search-overlay.component';
import { ToastComponent } from './shared/ui/toast.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, CartDrawerComponent, SearchOverlayComponent, ToastComponent],
  template: `
    <a class="skip-link" href="#main">Skip to content</a>
    <app-header></app-header>
    <main id="main"><router-outlet></router-outlet></main>
    <app-footer></app-footer>
    <app-cart-drawer></app-cart-drawer>
    <app-search-overlay></app-search-overlay>
    <app-toast></app-toast>`,
  styles: ['main { min-height: 60vh; }'],
})
export class AppComponent implements OnInit {
  private auth = inject(AuthService);
  private cart = inject(CartService);
  private wishlist = inject(WishlistService);

  ngOnInit(): void {
    // On sign-in: merge the guest bag and load saved items. On sign-out: back to the guest bag.
    this.auth.user$.pipe(distinctUntilChanged((a, b) => a?._id === b?._id)).subscribe((user) => {
      if (user) {
        this.cart.syncAfterLogin().subscribe({ error: () => undefined });
        this.wishlist.load().subscribe({ error: () => undefined });
      } else {
        this.cart.onLogout();
        this.wishlist.clear();
      }
    });
  }
}
