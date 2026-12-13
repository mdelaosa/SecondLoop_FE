import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../config';
import { AuthService } from '../services/auth.service';
import { AuthSessionService } from '../services/auth-session.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const esApi = req.url === API_BASE_URL || req.url.startsWith(`${API_BASE_URL}/`) ||
    req.url.startsWith(`${API_BASE_URL}?`);
  if (!esApi || req.url.split('?')[0] === `${API_BASE_URL}/auth/login` ||
      req.url.split('?')[0] === `${API_BASE_URL}/auth/registro`) {
    return next(req);
  }

  const auth = inject(AuthService);
  const token = auth.token();
  const tokenPeticion = req.headers.get('Authorization') ?? token;
  if (!tokenPeticion) {
    return next(req);
  }

  const session = inject(AuthSessionService);
  const router = inject(Router);
  const cerrarSesion = () => {
    if (auth.token() !== tokenPeticion) return;
    session.logout();
    void router.navigate(['/login'], { queryParams: { sesion: 'expirada' } });
  };

  if (tokenPeticion === token && !auth.estaAutenticado()) {
    cerrarSesion();
    return throwError(() => new HttpErrorResponse({
      status: 401,
      url: req.url,
      error: { message: 'La sesión ha caducado o ya no es válida.' },
    }));
  }

  const autorizada = req.headers.has('Authorization')
    ? req
    : req.clone({ setHeaders: { Authorization: tokenPeticion } });
  return next(autorizada).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        cerrarSesion();
      }
      return throwError(() => error);
    }),
  );
};
