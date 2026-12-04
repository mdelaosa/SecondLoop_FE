import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from '../config';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();

  if (!token || !req.url.startsWith(API_BASE_URL)) {
    return next(req);
  }

  // El backend lee el encabezado tal cual: el token viaja sin el prefijo `Bearer`.
  return next(req.clone({ setHeaders: { Authorization: token } }));
};
