import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, ElementRef, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { Product } from 'src/app/core/models';
import { ProductService } from 'src/app/core/services/product.service';
import { UiService } from 'src/app/core/services/ui.service';
import { ImgPipe } from '../pipes/img.pipe';
import { MoneyPipe } from '../pipes/money.pipe';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-search-overlay',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, FormsModule, RouterLink, IconComponent, MoneyPipe, ImgPipe],
  template: `
    <div class="overlay" *ngIf="ui.searchOpen$ | async" role="dialog" aria-label="Search">
      <div class="container panel">
        <form (ngSubmit)="submit()" class="row">
          <app-icon name="search"></app-icon>
          <input #box class="q" type="search" name="q" [(ngModel)]="term" (ngModelChange)="input$.next($event)" placeholder="Search for products, brands…" autocomplete="off" />
          <button type="button" class="icon-btn" aria-label="Close search" (click)="ui.closeAll()"><app-icon name="close"></app-icon></button>
        </form>
        <div class="quick" *ngIf="!term.trim()">
          <span class="muted">Popular:</span>
          <a *ngFor="let s of popular" routerLink="/catalog" [queryParams]="{ q: s }" (click)="ui.closeAll()">{{ s }}</a>
        </div>
        <ng-container *ngIf="term.trim()">
          <p class="muted state" *ngIf="loading">Searching…</p>
          <p class="muted state" *ngIf="!loading && !results.length">No results for “{{ term }}”.</p>
          <ul class="results" *ngIf="results.length">
            <li *ngFor="let p of results">
              <a [routerLink]="['/product', p._id]" (click)="ui.closeAll()">
                <img [src]="p.images[0] | img" [alt]="p.name" width="56" height="70" />
                <span class="t"><strong>{{ p.name }}</strong><span class="muted">{{ p.brand }}</span></span>
                <span class="price"><span class="now" [class.sale]="p.discountPercent">{{ p.salePrice | money }}</span></span>
              </a>
            </li>
          </ul>
          <button class="btn btn-outline" *ngIf="results.length" (click)="submit()">View all results</button>
        </ng-container>
      </div>
    </div>`,
  styles: [`
    .overlay { position: fixed; inset: 0; z-index: 200; background: #fff; overflow-y: auto; animation: in .2s var(--ease); }
    @keyframes in { from { opacity: 0; } }
    .panel { padding-block: 16px 48px; display: grid; gap: 20px; max-width: 820px; }
    .row { display: flex; align-items: center; gap: 12px; border-bottom: 2px solid var(--ink); padding-bottom: 8px; }
    .q { flex: 1; border: 0; outline: 0; font-size: 22px; padding: 8px 0; background: none; min-width: 0; }
    .quick { display: flex; flex-wrap: wrap; gap: 8px 18px; align-items: center; }
    .quick a { text-decoration: underline; text-underline-offset: 3px; }
    .results { display: grid; }
    .results a { display: grid; grid-template-columns: 56px 1fr auto; gap: 16px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--line); }
    .results img { width: 56px; height: 70px; object-fit: cover; background: var(--soft); }
    .t { display: grid; font-size: 14px; }
    .state { padding: 12px 0; }
    .btn { justify-self: start; }
  `],
})
export class SearchOverlayComponent {
  ui = inject(UiService);
  private products = inject(ProductService);
  private router = inject(Router);
  @ViewChild('box') set box(el: ElementRef<HTMLInputElement> | undefined) { el?.nativeElement.focus(); }

  term = '';
  loading = false;
  results: Product[] = [];
  popular = ['Dress', 'Sweatshirt', 'Serum', 'Jacket'];
  input$ = new Subject<string>();

  constructor() {
    this.input$.pipe(
      debounceTime(250), distinctUntilChanged(),
      switchMap((q) => {
        if (!q.trim()) { this.results = []; this.loading = false; return of(null); }
        this.loading = true;
        return this.products.list({ q: q.trim(), limit: 6 }).pipe(catchError(() => of(null)));
      }),
    ).subscribe((r) => { if (r) { this.results = r.data; } this.loading = false; });
  }

  submit() {
    const q = this.term.trim();
    if (!q) return;
    this.ui.closeAll();
    this.router.navigate(['/catalog'], { queryParams: { q } });
  }
}
