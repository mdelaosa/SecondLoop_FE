import { CanActivateFn } from '@angular/router';

export const moderatorGuard: CanActivateFn = () => {
  // Temporalmente abierto para probar las pantallas con cualquier sesión o sin iniciar sesión.
  return true;

  /*
  const session = inject(AuthSessionService);
  const router = inject(Router);
  const role = await session.resolveRole();

  if (role === 'MODERADOR' || role === 'ADMINISTRADOR') {
    return true;
  }

  return router.createUrlTree(['/login']);
  */
};
