import { Component, computed, input } from '@angular/core';
import { ESTADO_BADGE } from '../../models/acciones-articulo';
import { EstadoArticulo } from '../../models/enums';

/** Etiqueta con el estado del artículo (Borrador, Publicado…). */
@Component({
  selector: 'app-estado-badge',
  template: `<span class="badge" [class]="badge().clase">{{ badge().texto }}</span>`,
  styleUrl: './estado-badge.scss',
})
export class EstadoBadge {
  readonly estado = input.required<EstadoArticulo>();

  protected readonly badge = computed(() => ESTADO_BADGE[this.estado()]);
}
