import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Category, Discount } from 'src/app/core/models';
import { AdminService } from 'src/app/core/services/admin.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { errMsg } from 'src/app/core/utils/http';

interface Form { title: string; description: string; percentage: number; categories: string[]; startsAt: string; endsAt: string; active: boolean; }
const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : '');

@Component({
  selector: 'app-admin-discounts',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, FormsModule],
  template: `
    <div class="bar"><h1 class="page-title">Promotions</h1><button class="btn btn-primary btn-sm" (click)="openNew()">New promotion</button></div>
    <p class="form-error" *ngIf="error">{{ error }}</p>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Promotion</th><th>Discount</th><th>Applies to</th><th>Dates</th><th>Active</th><th></th></tr></thead>
      <tbody><tr *ngFor="let d of items">
        <td><strong>{{ d.title }}</strong><br /><span class="muted">{{ d.description }}</span></td><td>{{ d.percentage }}%</td><td>{{ scope(d) }}</td>
        <td>{{ d.startsAt ? (d.startsAt | date: 'MMM d') : 'Now' }} → {{ d.endsAt ? (d.endsAt | date: 'MMM d, y') : 'No end' }}</td>
        <td><input type="checkbox" [checked]="d.active" (change)="toggle(d, $any($event.target).checked)" [attr.aria-label]="'Active: ' + d.title" /></td>
        <td class="act"><button class="btn-text" (click)="edit(d)">Edit</button> <button class="btn-text del" (click)="remove(d)">Delete</button></td></tr>
        <tr *ngIf="!items.length"><td colspan="6" class="muted">No promotions yet.</td></tr></tbody></table></div>
    <p class="muted hint">Prices update everywhere automatically while a promotion is active. If several apply to a product, the highest discount wins.</p>

    <div class="modal" *ngIf="f" (click)="f = null"><form class="dialog" (click)="$event.stopPropagation()" (ngSubmit)="save()" #fm="ngForm">
      <h2>{{ id ? 'Edit promotion' : 'New promotion' }}</h2>
      <div class="field"><label for="dt">Title</label><input id="dt" class="input" name="title" [(ngModel)]="f.title" required /></div>
      <div class="field"><label for="dd">Short description (shown on the home page)</label><input id="dd" class="input" name="description" [(ngModel)]="f.description" /></div>
      <div class="form-grid">
        <div class="field"><label for="dp">Discount %</label><input id="dp" class="input" type="number" min="1" max="90" name="percentage" [(ngModel)]="f.percentage" required /></div>
        <label class="check"><input type="checkbox" name="active" [(ngModel)]="f.active" /> Active</label>
        <div class="field"><label for="ds">Starts</label><input id="ds" class="input" type="date" name="startsAt" [(ngModel)]="f.startsAt" /></div>
        <div class="field"><label for="de">Ends</label><input id="de" class="input" type="date" name="endsAt" [(ngModel)]="f.endsAt" /></div>
      </div>
      <fieldset><legend class="label">Categories (leave empty for the whole store)</legend>
        <div class="cats"><label class="check" *ngFor="let c of categories"><input type="checkbox" [checked]="f.categories.includes(c._id)" (change)="pick(c._id, $any($event.target).checked)" /> {{ c.name }}</label></div></fieldset>
      <p class="form-error" *ngIf="formError">{{ formError }}</p>
      <div class="actions"><button type="button" class="btn btn-outline" (click)="f = null">Cancel</button><button class="btn btn-primary" type="submit" [disabled]="saving || fm.invalid">Save</button></div>
    </form></div>`,
  styles: [`
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; } .act { white-space: nowrap; } .del { color: var(--sale); margin-left: 10px; } .hint { margin-top: 12px; font-size: 12px; }
    .modal { position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 250; display: grid; place-items: center; padding: 16px; overflow-y: auto; } .dialog { background: #fff; width: min(100%, 560px); padding: 28px; display: grid; gap: 16px; max-height: 94vh; overflow-y: auto; } h2 { font-size: 14px; letter-spacing: .14em; text-transform: uppercase; }
    fieldset { border: 0; padding: 0; margin: 0; } .cats { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; margin-top: 8px; } .check { display: flex; gap: 10px; align-items: center; } .check input { accent-color: var(--ink); width: 16px; height: 16px; }
    .actions { display: flex; justify-content: flex-end; gap: 8px; }
  `],
})
export class AdminDiscountsComponent implements OnInit {
  private api = inject(AdminService);
  private toast = inject(ToastService);
  items: Discount[] = []; categories: Category[] = []; error = '';
  f: Form | null = null; id = ''; saving = false; formError = '';

  ngOnInit(): void { this.api.categories().subscribe((c) => (this.categories = c)); this.load(); }
  load() { this.api.discounts().subscribe({ next: (d) => (this.items = d), error: (e) => (this.error = errMsg(e)) }); }
  scope(d: Discount) {
    const ids = (d.categories ?? []).map((c) => (typeof c === 'string' ? c : c._id));
    if (ids.length) return ids.map((id) => this.categories.find((c) => c._id === id)?.name ?? '…').join(', ');
    return d.products?.length ? `${d.products.length} selected products` : 'Whole store';
  }
  openNew() { this.id = ''; this.formError = ''; this.f = { title: '', description: '', percentage: 10, categories: [], startsAt: day(new Date().toISOString()), endsAt: '', active: true }; }
  edit(d: Discount) {
    this.id = d._id; this.formError = '';
    this.f = { title: d.title, description: d.description ?? '', percentage: d.percentage, categories: (d.categories ?? []).map((c) => (typeof c === 'string' ? c : c._id)), startsAt: day(d.startsAt), endsAt: day(d.endsAt), active: d.active ?? true };
  }
  pick(id: string, on: boolean) { if (!this.f) return; this.f.categories = on ? [...this.f.categories, id] : this.f.categories.filter((x) => x !== id); }
  toggle(d: Discount, active: boolean) { this.api.updateDiscount(d._id, { active }).subscribe({ next: () => { d.active = active; }, error: (e) => { this.toast.error(errMsg(e)); this.load(); } }); }
  save() {
    if (!this.f) return;
    const f = this.f;
    const body = { title: f.title.trim(), description: f.description, percentage: Number(f.percentage), categories: f.categories, active: f.active,
      startsAt: f.startsAt ? `${f.startsAt}T00:00:00.000Z` : null, endsAt: f.endsAt ? `${f.endsAt}T23:59:59.000Z` : null };
    this.saving = true; this.formError = '';
    const req = this.id ? this.api.updateDiscount(this.id, body) : this.api.createDiscount(body);
    req.subscribe({ next: () => { this.saving = false; this.f = null; this.toast.show('Promotion saved'); this.load(); }, error: (e) => { this.saving = false; this.formError = errMsg(e); } });
  }
  remove(d: Discount) {
    if (!confirm(`Delete promotion "${d.title}"?`)) return;
    this.api.deleteDiscount(d._id).subscribe({ next: () => { this.toast.show('Promotion deleted'); this.load(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
}
