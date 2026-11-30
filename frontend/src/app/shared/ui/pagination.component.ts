import { NgFor, NgIf } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [NgFor, NgIf, IconComponent],
  template: `
    <nav class="pg" *ngIf="pages > 1" aria-label="Pagination">
      <button (click)="go(page - 1)" [disabled]="page <= 1" aria-label="Previous page"><app-icon name="left" [size]="18"></app-icon></button>
      <ng-container *ngFor="let p of list()">
        <span *ngIf="p === 0" class="gap">…</span>
        <button *ngIf="p !== 0" [class.on]="p === page" [attr.aria-current]="p === page ? 'page' : null" (click)="go(p)">{{ p }}</button>
      </ng-container>
      <button (click)="go(page + 1)" [disabled]="page >= pages" aria-label="Next page"><app-icon name="right" [size]="18"></app-icon></button>
    </nav>`,
  styles: [`
    .pg { display: flex; justify-content: center; gap: 6px; margin-top: 48px; }
    button, .gap { min-width: 40px; height: 40px; display: grid; place-items: center; border: 1px solid transparent; }
    button:hover:not([disabled]) { border-color: var(--ink); }
    button.on { background: var(--ink); color: #fff; }
    button[disabled] { opacity: .3; cursor: default; }
  `],
})
export class PaginationComponent {
  @Input() page = 1;
  @Input() pages = 1;
  @Output() pageChange = new EventEmitter<number>();
  go(p: number) { if (p >= 1 && p <= this.pages && p !== this.page) this.pageChange.emit(p); }
  /** 0 marks an ellipsis. */
  list(): number[] {
    const out: number[] = [];
    for (let p = 1; p <= this.pages; p++) {
      if (p === 1 || p === this.pages || Math.abs(p - this.page) <= 1) out.push(p);
      else if (out[out.length - 1] !== 0) out.push(0);
    }
    return out;
  }
}
