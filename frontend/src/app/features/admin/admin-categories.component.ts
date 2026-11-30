import { NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Category } from 'src/app/core/models';
import { AdminService } from 'src/app/core/services/admin.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { errMsg } from 'src/app/core/utils/http';
import { ImgPipe } from 'src/app/shared/pipes/img.pipe';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, ImgPipe],
  template: `
    <div class="bar"><h1 class="page-title">Categories</h1><button class="btn btn-primary btn-sm" (click)="openNew()">New category</button></div>
    <p class="form-error" *ngIf="error">{{ error }}</p>
    <div class="table-wrap"><table class="table">
      <thead><tr><th></th><th>Name</th><th>Section</th><th>Slug</th><th></th></tr></thead>
      <tbody><tr *ngFor="let c of items"><td><img [src]="c.image | img" alt="" width="40" height="50" /></td><td><strong>{{ c.name }}</strong><br /><span class="muted">{{ c.description }}</span></td><td>{{ c.group }}</td><td class="muted">{{ c.slug }}</td>
        <td class="act"><button class="btn-text" (click)="edit(c)">Edit</button> <button class="btn-text del" (click)="remove(c)">Delete</button></td></tr></tbody></table></div>
    <p class="muted hint">Section controls where a category appears: Beauty categories are grouped under the Beauty menu.</p>

    <div class="modal" *ngIf="f" (click)="f = null"><form class="dialog" (click)="$event.stopPropagation()" (ngSubmit)="save()" #fm="ngForm">
      <h2>{{ id ? 'Edit category' : 'New category' }}</h2>
      <div class="field"><label for="cn">Name</label><input id="cn" class="input" name="name" [(ngModel)]="f.name" required /></div>
      <div class="field"><label for="cg">Section</label><select id="cg" class="select" name="group" [(ngModel)]="f.group"><option value="fashion">Fashion</option><option value="accessories">Accessories</option><option value="beauty">Beauty</option></select></div>
      <div class="field"><label for="ci">Image path or URL</label><input id="ci" class="input" name="image" [(ngModel)]="f.image" placeholder="assets/products/my-image.jpg" /></div>
      <div class="field"><label for="cd">Description</label><input id="cd" class="input" name="description" [(ngModel)]="f.description" /></div>
      <p class="form-error" *ngIf="formError">{{ formError }}</p>
      <div class="actions"><button type="button" class="btn btn-outline" (click)="f = null">Cancel</button><button class="btn btn-primary" type="submit" [disabled]="saving || fm.invalid">Save</button></div>
    </form></div>`,
  styles: [`
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; } td img { width: 40px; height: 50px; object-fit: cover; background: var(--soft); } .act { white-space: nowrap; } .del { color: var(--sale); margin-left: 10px; } .hint { margin-top: 12px; font-size: 12px; }
    .modal { position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 250; display: grid; place-items: center; padding: 16px; } .dialog { background: #fff; width: min(100%, 480px); padding: 28px; display: grid; gap: 16px; } h2 { font-size: 14px; letter-spacing: .14em; text-transform: uppercase; }
    .actions { display: flex; justify-content: flex-end; gap: 8px; }
  `],
})
export class AdminCategoriesComponent implements OnInit {
  private api = inject(AdminService);
  private toast = inject(ToastService);
  items: Category[] = []; error = '';
  f: { name: string; group: string; image: string; description: string } | null = null;
  id = ''; saving = false; formError = '';

  ngOnInit(): void { this.load(); }
  load() { this.api.categories().subscribe({ next: (c) => (this.items = c), error: (e) => (this.error = errMsg(e)) }); }
  openNew() { this.id = ''; this.formError = ''; this.f = { name: '', group: 'fashion', image: '', description: '' }; }
  edit(c: Category) { this.id = c._id; this.formError = ''; this.f = { name: c.name, group: c.group, image: c.image ?? '', description: c.description ?? '' }; }
  save() {
    if (!this.f) return;
    this.saving = true; this.formError = '';
    const req = this.id ? this.api.updateCategory(this.id, this.f) : this.api.createCategory(this.f);
    req.subscribe({ next: () => { this.saving = false; this.f = null; this.toast.show('Category saved'); this.load(); }, error: (e) => { this.saving = false; this.formError = errMsg(e); } });
  }
  remove(c: Category) {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    this.api.deleteCategory(c._id).subscribe({ next: () => { this.toast.show('Category deleted'); this.load(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
}
