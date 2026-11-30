import { NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth.service';
import { errMsg } from 'src/app/core/utils/http';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [NgIf, FormsModule, RouterLink],
  template: `
    <div class="container wrap">
      <div class="card">
        <div class="tabs" role="tablist">
          <a role="tab" routerLink="/login" [queryParams]="rq" [class.on]="mode === 'login'">Sign in</a>
          <a role="tab" routerLink="/register" [queryParams]="rq" [class.on]="mode === 'register'">Create account</a>
        </div>
        <form (ngSubmit)="submit(f.valid)" #f="ngForm" novalidate>
          <div class="field" *ngIf="mode === 'register'"><label for="name">Full name</label>
            <input id="name" class="input" name="name" [(ngModel)]="name" required autocomplete="name" [class.invalid]="submitted && !name" />
            <span class="error-text" *ngIf="submitted && !name">Enter your name.</span></div>
          <div class="field"><label for="email">Email</label>
            <input id="email" class="input" type="email" name="email" [(ngModel)]="email" required email autocomplete="email" #em="ngModel" [class.invalid]="submitted && em.invalid" />
            <span class="error-text" *ngIf="submitted && em.invalid">Enter a valid email address.</span></div>
          <div class="field"><label for="password">Password</label>
            <input id="password" class="input" type="password" name="password" [(ngModel)]="password" required minlength="8" [autocomplete]="mode === 'login' ? 'current-password' : 'new-password'" #pw="ngModel" [class.invalid]="submitted && pw.invalid" />
            <span class="error-text" *ngIf="submitted && pw.invalid">{{ mode === 'register' ? 'Use at least 8 characters.' : 'Enter your password.' }}</span></div>
          <p class="form-error" *ngIf="error" role="alert">{{ error }}</p>
          <button class="btn btn-primary btn-block" type="submit" [disabled]="busy">{{ busy ? 'Please wait…' : (mode === 'login' ? 'Sign in' : 'Create account') }}</button>
        </form>
        <p class="muted alt" *ngIf="mode === 'login'">New to SuperChic? <a class="btn-text" routerLink="/register" [queryParams]="rq">Create an account</a></p>
        <p class="muted alt" *ngIf="mode === 'register'">Already have an account? <a class="btn-text" routerLink="/login" [queryParams]="rq">Sign in</a></p>
      </div>
    </div>`,
  styles: [`
    .wrap { display: grid; place-items: start center; padding-block: clamp(32px, 8vw, 96px); }
    .card { width: min(100%, 440px); display: grid; gap: 24px; }
    .tabs { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid var(--line); }
    .tabs a { text-align: center; padding: 14px 0; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); border-bottom: 2px solid transparent; margin-bottom: -1px; }
    .tabs a.on { color: var(--ink); border-color: var(--ink); font-weight: 600; }
    form { display: grid; gap: 18px; } .alt { text-align: center; }
  `],
})
export class AuthComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);

  mode: 'login' | 'register' = 'login';
  name = ''; email = ''; password = '';
  busy = false; submitted = false; error = '';
  rq: Record<string, string> = {};

  ngOnInit(): void {
    this.mode = this.route.snapshot.data['mode'];
    const r = this.route.snapshot.queryParamMap.get('returnUrl');
    if (r) this.rq = { returnUrl: r };
    if (this.auth.isLoggedIn) this.router.navigateByUrl(this.target());
  }

  /** Only allow in-app paths, to avoid open redirects. */
  private target(): string {
    const r = this.route.snapshot.queryParamMap.get('returnUrl');
    return r && r.startsWith('/') && !r.startsWith('//') ? r : '/account';
  }

  submit(valid: boolean | null): void {
    this.submitted = true; this.error = '';
    if (!valid) return;
    this.busy = true;
    const req = this.mode === 'login'
      ? this.auth.login({ email: this.email, password: this.password })
      : this.auth.register({ name: this.name, email: this.email, password: this.password });
    req.subscribe({ next: () => this.router.navigateByUrl(this.target()), error: (e) => { this.busy = false; this.error = errMsg(e); } });
  }
}
