import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `<div class="container"><div class="empty-state"><h2>Page not found</h2><p class="muted">The page you're looking for doesn't exist.</p><a class="btn btn-primary" routerLink="/">Back to home</a></div></div>`,
})
export class NotFoundComponent {}
