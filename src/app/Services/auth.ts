import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';

import { environment } from '../../environments/environment.development';
import { AdminUser, ApiSuccess, LoginData } from './admin-api.types';

const TOKEN_KEY = 'admin_token';
const REFRESH_KEY = 'admin_refresh';
const USER_KEY = 'admin_user';

/**
 * Dashboard authentication. Reuses the backend /auth/login endpoint but only
 * admits super-admins — the dashboard is the platform console, not a tenant app.
 * The access token is stored under `admin_token`, which the auth interceptor
 * already attaches to API requests.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private base = environment.apiUrl;

  private readonly _user = signal<AdminUser | null>(this.readUser());

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null && !!this.token);

  get token(): string | null {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  }

  login(email: string, password: string): Observable<AdminUser> {
    return this.http
      .post<ApiSuccess<LoginData>>(`${this.base}/auth/login`, {
        email,
        password,
        device_name: 'dashboard',
      })
      .pipe(
        map((res) => {
          const data = res.data;
          if (data.user.role !== 'super_admin') {
            // Discard the freshly-issued token — this account may not use the console.
            throw { status: 403, error: { message: 'This dashboard is for administrators only.' } };
          }
          this.persist(data);
          return data.user;
        }),
      );
  }

  /** Best-effort server-side logout, then clear local session and route to login. */
  logout(): void {
    const refresh = typeof localStorage !== 'undefined' ? localStorage.getItem(REFRESH_KEY) : null;
    if (this.token) {
      this.http
        .post(`${this.base}/auth/logout`, { refresh_token: refresh })
        .subscribe({ next: () => {}, error: () => {} });
    }
    this.clear();
    this.router.navigate(['/login']);
  }

  /** Clear the session without a server round-trip (used by the interceptor on 401). */
  clearSession(): void {
    this.clear();
  }

  private persist(data: LoginData): void {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(REFRESH_KEY, data.refresh_token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    this._user.set(data.user);
  }

  private clear(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_KEY);
      localStorage.removeItem(USER_KEY);
    }
    this._user.set(null);
  }

  private readUser(): AdminUser | null {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AdminUser;
    } catch {
      return null;
    }
  }
}
