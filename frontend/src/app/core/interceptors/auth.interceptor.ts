import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, Observable, throwError } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuthService } from '../services/auth.service';

/** Adds the JWT to API calls only (never to third-party hosts) and logs out on 401. */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService, private router: Router) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const isApi = req.url.startsWith(environment.apiUrl);
    const token = this.auth.token;
    const authed = isApi && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

    return next.handle(authed).pipe(
      catchError((err: HttpErrorResponse) => {
        if (isApi && err.status === 401 && token) {
          // Expired/invalid session: sign out, and only redirect if the page itself needs an account.
          this.auth.logout();
          const url = this.router.url;
          if (['/account', '/checkout', '/wishlist', '/admin'].some((p) => url.startsWith(p))) {
            this.router.navigate(['/login'], { queryParams: { returnUrl: url } });
          }
        }
        return throwError(() => err);
      })
    );
  }
}
