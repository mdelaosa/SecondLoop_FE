import { Injectable, signal } from '@angular/core';

/**
 * Abre el modal de "Vende una prenda" desde cualquier sitio (navbar, perfil, /articulos/nuevo).
 * El modal se pinta una sola vez en app.html. La edición no pasa por aquí: la abre
 * AccionesArticulo con el artículo completo.
 */
@Injectable({ providedIn: 'root' })
export class ArticuloFormModalService {
  private readonly abiertoState = signal(false);
  readonly abierto = this.abiertoState.asReadonly();

  abrir(): void {
    this.abiertoState.set(true);
  }

  cerrar(): void {
    this.abiertoState.set(false);
  }
}
