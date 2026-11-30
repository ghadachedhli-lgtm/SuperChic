import { NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Category, Pagination, Product } from 'src/app/core/models';
import { AdminService, ProductInput } from 'src/app/core/services/admin.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { errMsg } from 'src/app/core/utils/http';
import { ImgPipe } from 'src/app/shared/pipes/img.pipe';
import { MoneyPipe } from 'src/app/shared/pipes/money.pipe';
import { PaginationComponent } from 'src/app/shared/ui/pagination.component';

const blank = (): Form => ({ name: '', brand: '', description: '', price: 0, stock: 0, category: '', gender: 'unisex', sizes: 'XS, S, M, L, XL', images: '', colors: '', featured: false });
interface Form { name: string; brand: string; description: string; price: number; stock: number; category: string; gender: string; sizes: string; images: string; colors: string; featured: boolean; }

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, MoneyPipe, ImgPipe, PaginationComponent],
  template: `
    <div class="bar"><h1 class="page-title">Products</h1><button class="btn btn-primary btn-sm" (click)="openNew()">New product</button></div>
    <form class="search" (ngSubmit)="search()"><input class="input" name="q" [(ngModel)]="q" placeholder="Search by name or brand" aria-label="Search products" /><button class="btn btn-outline btn-sm" type="submit">Search</button></form>
    <p class="form-error" *ngIf="error">{{ error }}</p>

    <div class="table-wrap"><table class="table">
      <thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Featured</th><th></th></tr></thead>
      <tbody>
        <tr *ngFor="let p of items">
          <td><img [src]="p.images[0] | img" alt="" width="40" height="50" /></td>
          <td><strong>{{ p.name }}</strong><br /><span class="muted">{{ p.brand }}</span></td><td>{{ p.category.name }}</td>
          <td>{{ p.price | money }}<span class="muted" *ngIf="p.discountPercent"><br />now {{ p.salePrice | money }}</span></td>
          <td [style.color]="p.stock === 0 ? 'var(--sale)' : p.stock <= 5 ? 'var(--warn)' : ''">{{ p.stock }}</td><td>{{ p.featured ? 'Yes' : '' }}</td>
          <td class="act"><button class="btn-text" (click)="edit(p)">Edit</button> <button class="btn-text del" (click)="remove(p)">Delete</button></td>
        </tr>
        <tr *ngIf="!items.length && !loading"><td colspan="7" class="muted">No products found.</td></tr>
      </tbody></table></div>
    <app-pagination *ngIf="pagination" [page]="pagination.page" [pages]="pagination.pages" (pageChange)="go($event)"></app-pagination>

    <div class="modal" *ngIf="form" (click)="close()"><form class="dialog" (click)="$event.stopPropagation()" (ngSubmit)="save()" #f="ngForm" role="dialog" aria-label="Product form">
      <h2>{{ editingId ? 'Edit product' : 'New product' }}</h2>
      <div class="form-grid">
        <div class="field full"><label for="pn">Name</label><input id="pn" class="input" name="name" [(ngModel)]="form.name" required /></div>
        <div class="field"><label for="pb">Brand</label><input id="pb" class="input" name="brand" [(ngModel)]="form.brand" /></div>
        <div class="field"><label for="pc">Category</label><select id="pc" class="select" name="category" [(ngModel)]="form.category" required><option value="" disabled>Select…</option><option *ngFor="let c of categories" [value]="c._id">{{ c.name }}</option></select></div>
        <div class="field"><label for="pp">Price</label><input id="pp" class="input" type="number" min="0" step="0.01" name="price" [(ngModel)]="form.price" required /></div>
        <div class="field"><label for="ps">Stock</label><input id="ps" class="input" type="number" min="0" name="stock" [(ngModel)]="form.stock" required /></div>
        <div class="field"><label for="pg">Gender</label><select id="pg" class="select" name="gender" [(ngModel)]="form.gender"><option value="women">Women</option><option value="men">Men</option><option value="unisex">Unisex</option></select></div>
        <div class="field"><label for="pz">Sizes (comma separated)</label><input id="pz" class="input" name="sizes" [(ngModel)]="form.sizes" placeholder="S, M, L or One size" /></div>
        <div class="field full"><label for="pi">Image paths or URLs (one per line)</label><textarea id="pi" class="textarea" name="images" [(ngModel)]="form.images" placeholder="assets/products/my-item.jpg"></textarea></div>
        <div class="field full"><label for="pcol">Colours (optional, one per line: Name | #hex | image paths separated by commas)</label><textarea id="pcol" class="textarea" name="colors" [(ngModel)]="form.colors" placeholder="Black | #111111 | assets/products/a.jpg, assets/products/a2.jpg"></textarea></div>
        <div class="field full"><label for="pd">Description</label><textarea id="pd" class="textarea" name="description" [(ngModel)]="form.description"></textarea></div>
        <label class="check full"><input type="checkbox" name="featured" [(ngModel)]="form.featured" /> Show in "Trending now" on the home page</label>
      </div>
      <p class="form-error" *ngIf="formError">{{ formError }}</p>
      <div class="actions"><button type="button" class="btn btn-outline" (click)="close()">Cancel</button><button class="btn btn-primary" type="submit" [disabled]="saving || f.invalid">{{ saving ? 'Saving…' : 'Save' }}</button></div>
    </form></div>`,
  styles: [`
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; } .search { display: flex; gap: 8px; margin-bottom: 16px; max-width: 460px; } .search .input { min-height: 36px; }
    td img { width: 40px; height: 50px; object-fit: cover; background: var(--soft); } .act { white-space: nowrap; } .del { color: var(--sale); margin-left: 10px; }
    .modal { position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 250; display: grid; place-items: center; padding: 16px; overflow-y: auto; }
    .dialog { background: #fff; width: min(100%, 640px); padding: 28px; display: grid; gap: 20px; max-height: 94vh; overflow-y: auto; } h2 { font-size: 14px; letter-spacing: .14em; text-transform: uppercase; }
    .actions { display: flex; justify-content: flex-end; gap: 8px; } .check { display: flex; gap: 10px; align-items: center; } .check input { accent-color: var(--ink); width: 16px; height: 16px; }
  `],
})
export class AdminProductsComponent implements OnInit {
  private api = inject(AdminService);
  private toast = inject(ToastService);
  items: Product[] = []; categories: Category[] = []; pagination?: Pagination;
  q = ''; page = 1; loading = true; error = '';
  form: Form | null = null; editingId = ''; saving = false; formError = '';

  ngOnInit(): void { this.api.categories().subscribe((c) => (this.categories = c)); this.load(); }
  load() {
    this.loading = true;
    this.api.products(this.q, this.page).subscribe({ next: (r) => { this.items = r.data; this.pagination = r.pagination; this.loading = false; this.error = ''; }, error: (e) => { this.error = errMsg(e); this.loading = false; } });
  }
  search() { this.page = 1; this.load(); }
  go(p: number) { this.page = p; this.load(); }

  openNew() { this.editingId = ''; this.form = blank(); this.formError = ''; }
  edit(p: Product) {
    this.editingId = p._id; this.formError = '';
    this.form = { name: p.name, brand: p.brand ?? '', description: p.description, price: p.price, stock: p.stock, category: p.category._id, gender: p.gender, sizes: p.sizes.join(', '), images: p.images.join('\n'), colors: (p.colors ?? []).map((c) => `${c.name} | ${c.hex ?? ''} | ${c.images.join(', ')}`).join('\n'), featured: p.featured };
  }
  close() { this.form = null; }
  /** One colour per line: "Name | #hex | image1, image2" */
  private parseColors(text: string) {
    return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [name, hex, imgs] = l.split('|').map((x) => x.trim());
      return { name, hex: hex || undefined, images: (imgs ?? '').split(',').map((x) => x.trim()).filter(Boolean) };
    }).filter((c) => c.name);
  }

  save() {
    if (!this.form) return;
    const f = this.form;
    const body: ProductInput = {
      name: f.name.trim(), brand: f.brand.trim(), description: f.description, price: Number(f.price), stock: Number(f.stock), category: f.category, gender: f.gender, featured: f.featured,
      sizes: f.sizes.split(',').map((s) => s.trim()).filter(Boolean), colors: this.parseColors(f.colors), images: f.images.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    this.saving = true; this.formError = '';
    const req = this.editingId ? this.api.updateProduct(this.editingId, body) : this.api.createProduct(body);
    req.subscribe({ next: () => { this.saving = false; this.form = null; this.toast.show('Product saved'); this.load(); }, error: (e) => { this.saving = false; this.formError = errMsg(e); } });
  }
  remove(p: Product) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    this.api.deleteProduct(p._id).subscribe({ next: () => { this.toast.show('Product deleted'); this.load(); }, error: (e) => this.toast.error(errMsg(e)) });
  }
}
