import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  if (inject(AuthService).estaAutenticado()) {
    return true;
  }

  // Todavía no hay pantalla de login en este repo, así que el visitante vuelve al inicio.
  return inject(Router).createUrlTree(['/']);
};
