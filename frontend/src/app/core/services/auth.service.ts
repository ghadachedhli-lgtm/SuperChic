import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Address, User } from '../models';

interface AuthResponse { token: string; user: User; }

const TOKEN_KEY = 'superchic.token';
const USER_KEY = 'superchic.user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = `${environment.apiUrl}/auth`;
  private readonly userSubject = new BehaviorSubject<User | null>(this.readUser());
  readonly user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient) {}

  get token(): string | null { return localStorage.getItem(TOKEN_KEY); }
  get user(): User | null { return this.userSubject.value; }
  get isLoggedIn(): boolean { return !!this.token && !!this.user; }
  get isAdmin(): boolean { return this.user?.role === 'admin'; }

  register(body: { name: string; email: string; password: string }) {
    return this.http.post<AuthResponse>(`${this.api}/register`, body).pipe(tap((r) => this.persist(r)));
  }

  login(body: { email: string; password: string }) {
    return this.http.post<AuthResponse>(`${this.api}/login`, body).pipe(tap((r) => this.persist(r)));
  }

  updateProfile(body: { name?: string; address?: Address }) {
    return this.http.patch<{ user: User }>(`${this.api}/me`, body).pipe(tap((r) => {
      localStorage.setItem(USER_KEY, JSON.stringify(r.user));
      this.userSubject.next(r.user);
    }));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.userSubject.next(null);
  }

  private persist(r: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, r.token);
    localStorage.setItem(USER_KEY, JSON.stringify(r.user));
    this.userSubject.next(r.user);
  }

  private readUser(): User | null {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  }
}
