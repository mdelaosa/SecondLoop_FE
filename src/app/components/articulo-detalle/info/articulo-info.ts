import { Component, computed, inject, input, output } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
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
import { ValoracionesService } from '../../../services/valoraciones.service';
import { formatearNota, mediaValoraciones } from '../../../utils/valoraciones';

const formatoPrecio = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

@Component({
  imports: [RouterLink, AccionesArticulo, EstadoBadge],
  selector: 'app-articulo-info',
  styleUrl: './articulo-info.scss',
  templateUrl: './articulo-info.html',
})
export class ArticuloInfo {
  private readonly valoracionesService = inject(ValoracionesService);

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

  /**
   * Valoraciones del vendedor, del mismo endpoint que el perfil; la media se calcula aquí,
   * igual que allí. Solo se piden de nuevo si cambia el vendedor, no al editar el artículo.
   * Si la petición falla no se muestra la valoración: no debe romper el detalle.
   */
  private readonly vendedorId = computed(() => this.articulo().vendedor_id);
  private readonly valoracionesVendedor = toSignal(
    toObservable(this.vendedorId).pipe(
      switchMap((id) => this.valoracionesService.getDeUsuario(id).pipe(catchError(() => of([])))),
    ),
    { initialValue: [] },
  );

  protected readonly numValoraciones = computed(() => this.valoracionesVendedor().length);

  /** null mientras carga o si el vendedor aún no tiene valoraciones. */
  protected readonly valoracion = computed(() => {
    const media = mediaValoraciones(this.valoracionesVendedor());
    return media === null ? null : formatearNota(media);
  });
}
