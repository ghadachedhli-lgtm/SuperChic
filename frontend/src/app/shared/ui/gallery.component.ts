import { NgFor, NgIf } from '@angular/common';
import { Component, HostListener, Input, OnChanges, OnDestroy, SimpleChanges, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ImgPipe } from '../pipes/img.pipe';
import { IconComponent } from './icon.component';

/**
 * Product gallery: thumbnails, hover-zoom on desktop, and a full-screen lightbox
 * (click to enlarge, click again to zoom + scroll/drag, arrows / Esc / swipe-friendly).
 */
@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [NgIf, NgFor, ImgPipe, IconComponent],
  template: `
    <div class="gallery" [class.single]="images.length < 2">
      <div class="thumbs" *ngIf="images.length > 1">
        <button *ngFor="let im of images; let i = index" [class.on]="i === idx" (click)="idx = i" [attr.aria-label]="'Show image ' + (i + 1)">
          <img [src]="im | img" alt="" width="64" height="80" loading="lazy" />
        </button>
      </div>

      <div class="stage" role="button" tabindex="0" aria-label="Enlarge image" (click)="show()" (keydown.enter)="show()"
           (mouseenter)="hover = canHover" (mouseleave)="hover = false" (mousemove)="move($event)">
        <img [src]="images[idx] | img" [alt]="alt" [class.zoom]="hover" [style.transform-origin]="origin" width="800" height="1000" fetchpriority="high" />
        <span class="hint" *ngIf="!hover">Click to enlarge</span>
        <ng-container *ngIf="images.length > 1">
          <button class="nav prev" aria-label="Previous image" (click)="step(-1, $event)"><app-icon name="left" [size]="20"></app-icon></button>
          <button class="nav next" aria-label="Next image" (click)="step(1, $event)"><app-icon name="right" [size]="20"></app-icon></button>
          <span class="count">{{ idx + 1 }} / {{ images.length }}</span>
        </ng-container>
      </div>
    </div>

    <div class="lb" *ngIf="open" role="dialog" aria-modal="true" aria-label="Image viewer" (click)="hide()">
      <button class="x" aria-label="Close" (click)="hide()"><app-icon name="close" [size]="26"></app-icon></button>
      <button class="lnav prev" *ngIf="images.length > 1" aria-label="Previous image" (click)="step(-1, $event)"><app-icon name="left" [size]="28"></app-icon></button>
      <div class="view" [class.zoomed]="zoomed" (click)="$event.stopPropagation()">
        <img [src]="images[idx] | img" [alt]="alt" (click)="zoomed = !zoomed" />
      </div>
      <button class="lnav next" *ngIf="images.length > 1" aria-label="Next image" (click)="step(1, $event)"><app-icon name="right" [size]="28"></app-icon></button>
      <p class="cap" (click)="$event.stopPropagation()">{{ zoomed ? 'Scroll or drag to look around · click to zoom out' : 'Click the image to zoom in' }}<span *ngIf="images.length > 1"> · {{ idx + 1 }} / {{ images.length }}</span></p>
    </div>`,
  styles: [`
    .gallery { display: grid; grid-template-columns: 72px 1fr; gap: 12px; align-items: start; } .gallery.single { grid-template-columns: 1fr; }
    .thumbs { display: grid; gap: 8px; align-content: start; } .thumbs button { border: 1px solid transparent; opacity: .7; } .thumbs button:hover { opacity: 1; } .thumbs button.on { border-color: var(--ink); opacity: 1; }
    .thumbs img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; background: var(--soft); }
    .stage { position: relative; aspect-ratio: 4 / 5; background: var(--soft); overflow: hidden; cursor: zoom-in; }
    .stage > img { width: 100%; height: 100%; object-fit: cover; transition: transform .25s var(--ease); }
    .stage > img.zoom { transform: scale(2.2); transition: transform .15s ease-out; }
    .hint { position: absolute; left: 12px; bottom: 12px; background: rgba(255,255,255,.92); font-size: 11px; letter-spacing: .08em; padding: 5px 10px; pointer-events: none; }
    .nav { position: absolute; top: 50%; transform: translateY(-50%); width: 38px; height: 38px; display: grid; place-items: center; background: rgba(255,255,255,.9); opacity: 0; transition: opacity .2s; }
    .stage:hover .nav, .nav:focus-visible { opacity: 1; } .prev { left: 10px; } .next { right: 10px; }
    .count { position: absolute; right: 12px; bottom: 12px; background: rgba(255,255,255,.92); font-size: 11px; padding: 4px 8px; pointer-events: none; }
    .lb { position: fixed; inset: 0; z-index: 220; background: #fff; display: grid; grid-template-columns: 64px 1fr 64px; grid-template-rows: 1fr auto; align-items: center; animation: in .2s var(--ease); }
    @keyframes in { from { opacity: 0; } }
    .x { position: absolute; top: 10px; right: 10px; width: 48px; height: 48px; display: grid; place-items: center; z-index: 2; background: #fff; }
    .lnav { width: 48px; height: 48px; display: grid; place-items: center; justify-self: center; background: rgba(255,255,255,.9); z-index: 2; }
    .view { grid-column: 2; grid-row: 1; height: 100%; min-height: 0; overflow: hidden; display: grid; place-items: center; }
    .view img { max-width: 100%; max-height: 100%; object-fit: contain; cursor: zoom-in; }
    .view.zoomed { overflow: auto; place-items: start; -webkit-overflow-scrolling: touch; } .view.zoomed img { max-width: none; max-height: none; width: 220%; cursor: zoom-out; }
    .cap { grid-column: 1 / -1; text-align: center; font-size: 12px; color: var(--muted); padding: 10px; }
    @media (max-width: 700px) {
      .gallery { grid-template-columns: 1fr; } .thumbs { grid-auto-flow: column; grid-auto-columns: 56px; overflow-x: auto; order: 2; }
      .nav { opacity: 1; } .lb { grid-template-columns: 1fr; } .lnav { position: absolute; top: 50%; } .lnav.prev { left: 4px; } .lnav.next { right: 4px; } .view { grid-column: 1; }
    }
  `],
})
export class GalleryComponent implements OnChanges, OnDestroy {
  @Input() images: string[] = [];
  @Input() alt = '';
  private doc = inject(DOCUMENT);

  idx = 0;
  hover = false;
  origin = '50% 50%';
  open = false;
  zoomed = false;

  get canHover(): boolean {
    const w = this.doc.defaultView;
    return !!w && typeof w.matchMedia === 'function' && w.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }

  ngOnChanges(c: SimpleChanges): void {
    if (c['images']) { this.idx = 0; this.zoomed = false; this.hover = false; }
  }
  ngOnDestroy(): void { this.doc.body.classList.remove('no-scroll'); }

  move(e: MouseEvent): void {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.origin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  }
  show(): void { this.open = true; this.zoomed = false; this.hover = false; this.doc.body.classList.add('no-scroll'); }
  hide(): void { this.open = false; this.zoomed = false; this.doc.body.classList.remove('no-scroll'); }
  step(d: number, e?: Event): void {
    e?.stopPropagation();
    this.idx = (this.idx + d + this.images.length) % this.images.length;
    this.zoomed = false;
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (!this.open) return;
    if (e.key === 'Escape') this.hide();
    else if (e.key === 'ArrowLeft') this.step(-1);
    else if (e.key === 'ArrowRight') this.step(1);
  }
}
