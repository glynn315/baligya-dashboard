import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment.development';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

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

  return next(authedReq);
};
