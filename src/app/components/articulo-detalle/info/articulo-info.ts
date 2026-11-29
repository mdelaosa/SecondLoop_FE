import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Articulo } from '../../../models/articulo';
import {
  ETIQUETA_CONSERVACION,
  ETIQUETA_ESTADO_ARTICULO,
  ETIQUETA_GENERO,
  ETIQUETA_TALLA,
} from '../../../models/enums';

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
  imports: [RouterLink],
  selector: 'app-articulo-info',
  styleUrl: './articulo-info.scss',
  templateUrl: './articulo-info.html',
})
export class ArticuloInfo {
  readonly articulo = input.required<Articulo>();

  // Number(): el back puede mandar el DECIMAL como texto ("38.00").
  protected readonly precio = computed(() => formatoPrecio.format(Number(this.articulo().precio)));

  protected readonly conservacion = computed(
    () => ETIQUETA_CONSERVACION[this.articulo().estado_conservacion],
  );
  protected readonly talla = computed(() => ETIQUETA_TALLA[this.articulo().talla]);
  protected readonly genero = computed(() => ETIQUETA_GENERO[this.articulo().genero]);

  /** Aviso si el artículo no está publicado (vendido, en revisión…). */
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
