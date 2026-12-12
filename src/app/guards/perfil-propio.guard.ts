import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * /usuarios/:id con el id del usuario logueado redirige a /perfil, para que vea su
 * perfil completo (todos sus artículos, sea cual sea su estado) entre desde donde entre.
 */
export const perfilPropioGuard: CanActivateFn = (route) => {
  const usuarioId = inject(AuthService).usuarioId();
  if (usuarioId !== null && Number(route.paramMap.get('id')) === usuarioId) {
    return inject(Router).createUrlTree(['/perfil']);
  }
  return true;
};
