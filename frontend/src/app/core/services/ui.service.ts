import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, combineLatest } from 'rxjs';

/** Open/closed state of the global overlays (bag drawer, search, mobile menu). */
@Injectable({ providedIn: 'root' })
export class UiService {
  private doc = inject(DOCUMENT);
  readonly cartOpen$ = new BehaviorSubject(false);
  readonly searchOpen$ = new BehaviorSubject(false);
  readonly menuOpen$ = new BehaviorSubject(false);

  constructor() {
    combineLatest([this.cartOpen$, this.searchOpen$, this.menuOpen$]).subscribe((open) =>
      this.doc.body.classList.toggle('no-scroll', open.some(Boolean)));
  }
  openCart() { this.closeAll(); this.cartOpen$.next(true); }
  openSearch() { this.closeAll(); this.searchOpen$.next(true); }
  openMenu() { this.closeAll(); this.menuOpen$.next(true); }
  closeAll() { this.cartOpen$.next(false); this.searchOpen$.next(false); this.menuOpen$.next(false); }
}
