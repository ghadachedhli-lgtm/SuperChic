import { AsyncPipe, NgFor } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ToastService } from 'src/app/core/services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [NgFor, AsyncPipe],
  template: `
    <div class="toasts" aria-live="polite" role="status">
      <div *ngFor="let t of toast.toasts$ | async" class="toast" [class]="'toast ' + t.type" (click)="toast.dismiss(t.id)">{{ t.text }}</div>
    </div>`,
  styles: [`
    .toasts { position: fixed; z-index: 300; left: 50%; bottom: 24px; transform: translateX(-50%); display: grid; gap: 8px; width: min(92vw, 420px); }
    .toast { background: var(--ink); color: #fff; padding: 14px 18px; font-size: 13px; cursor: pointer; animation: in .25s var(--ease); }
    .toast.error { background: var(--sale); }
    @keyframes in { from { opacity: 0; transform: translateY(8px); } }
  `],
})
export class ToastComponent { toast = inject(ToastService); }
