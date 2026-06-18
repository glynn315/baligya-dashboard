import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../environments/environment.development';
import { AuthService } from './auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const router = inject(Router);

  const token =
    (typeof localStorage !== 'undefined' && localStorage.getItem('admin_token')) ||
    environment.adminToken;

  const authedReq = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      })
    : req.clone({ setHeaders: { Accept: 'application/json' } });

  const isLoginRequest = req.url.endsWith('/auth/login');

  return next(authedReq).pipe(
    catchError((err: HttpErrorResponse) => {
      // An expired/invalid session on any non-login call ends the session.
      if (err.status === 401 && !isLoginRequest) {
        auth.clearSession();
        router.navigate(['/login']);
      }
      return throwError(() => err);
    }),
  );
};
