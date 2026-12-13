import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AuthSessionService } from '../services/auth-session.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const session = inject(AuthSessionService);
  const router = inject(Router);
  const teniaToken = auth.token() !== null;
  if (session.validarSesion()) {
    return true;
  }

  return teniaToken
    ? router.createUrlTree(['/login'], { queryParams: { sesion: 'expirada' } })
    : router.createUrlTree(['/']);
};
