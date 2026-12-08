import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthSessionService } from '../services/auth-session.service';

export const moderatorGuard: CanActivateFn = async () => {
  const session = inject(AuthSessionService);
  const router = inject(Router);
  const role = await session.resolveRole();

  if (role === 'MODERADOR' || role === 'ADMINISTRADOR') {
    return true;
  }

  return router.createUrlTree(['/login']);
};
