import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ArticuloFormModalService } from '../services/articulo-form-modal.service';

/**
 * /articulos/nuevo ya no es una página: crear un artículo se hace en el modal.
 * La ruta se mantiene para enlaces guardados o escritos a mano: abre el modal y
 * deja al usuario en su perfil, donde verá la prenda al publicarla.
 */
export const abrirFormularioArticulo: CanActivateFn = () => {
  inject(ArticuloFormModalService).abrir();
  return inject(Router).createUrlTree(['/perfil']);
};
