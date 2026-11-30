import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Toast { id: number; type: 'success' | 'error' | 'info'; text: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  private next = 1;
  private readonly subject = new BehaviorSubject<Toast[]>([]);
  readonly toasts$ = this.subject.asObservable();

  show(text: string, type: Toast['type'] = 'success', ms = 3500): void {
    const t: Toast = { id: this.next++, type, text };
    this.subject.next([...this.subject.value, t]);
    setTimeout(() => this.dismiss(t.id), ms);
  }
  error(text: string): void { this.show(text, 'error', 5000); }
  dismiss(id: number): void { this.subject.next(this.subject.value.filter((t) => t.id !== id)); }
}
