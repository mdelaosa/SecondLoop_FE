import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthSessionService } from '../services/auth-session.service';

export const moderatorGuard: CanActivateFn = async () => {
  const session = inject(AuthSessionService);
  const router = inject(Router);
  const role = await session.resolveRole();

  if (role === 'MODERADOR') {
    return true;
  }

  if (role === 'ADMINISTRADOR') {
    return router.createUrlTree(['/administracion']);
  }

  return router.createUrlTree(['/login']);
};
