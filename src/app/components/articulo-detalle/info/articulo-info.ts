import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ALERTA_ESTADO } from '../../../models/acciones-articulo';
import { Articulo } from '../../../models/articulo';
import {
  ETIQUETA_CONSERVACION,
  ETIQUETA_ESTADO_ARTICULO,
  ETIQUETA_GENERO,
  ETIQUETA_TALLA,
} from '../../../models/enums';
import { AccionesArticulo } from '../../../shared/acciones-articulo/acciones-articulo';
import { EstadoBadge } from '../../../shared/estado-badge/estado-badge';

const formatoPrecio = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const formatoValoracion = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

@Component({
  imports: [RouterLink, AccionesArticulo, EstadoBadge],
  selector: 'app-articulo-info',
  styleUrl: './articulo-info.scss',
  templateUrl: './articulo-info.html',
})
export class ArticuloInfo {
  readonly articulo = input.required<Articulo>();
  /** El artículo es del usuario logueado: acciones de propietario en vez de contactar. */
  readonly esPropio = input(false);

  readonly articuloActualizado = output<Articulo>();
  readonly articuloEliminado = output<number>();

  // Number(): el back puede mandar el DECIMAL como texto ("38.00").
  protected readonly precio = computed(() => formatoPrecio.format(Number(this.articulo().precio)));

  protected readonly conservacion = computed(
    () => ETIQUETA_CONSERVACION[this.articulo().estado_conservacion],
  );
  protected readonly talla = computed(() => ETIQUETA_TALLA[this.articulo().talla]);
  protected readonly genero = computed(() => ETIQUETA_GENERO[this.articulo().genero]);

  /** Explicación para el propietario cuando moderación bloquea el artículo. */
  protected readonly alertaEstado = computed(() => ALERTA_ESTADO[this.articulo().estado] ?? null);

  /** Aviso para visitantes si el artículo no está publicado (vendido, en revisión…). */
  protected readonly avisoEstado = computed(() => {
    const estado = this.articulo().estado;
    return estado === 'PUBLICADO' ? null : ETIQUETA_ESTADO_ARTICULO[estado];
  });

  protected readonly iniciales = computed(() => {
    const a = this.articulo();
    return (a.vendedor_nombre || a.vendedor_username).slice(0, 2).toUpperCase();
  });

  /** null si el back no manda la media o el vendedor aún no tiene valoraciones. */
  protected readonly valoracion = computed(() => {
    const media = this.articulo().vendedor_valoracion_media;
    return media == null ? null : formatoValoracion.format(media);
  });
}
