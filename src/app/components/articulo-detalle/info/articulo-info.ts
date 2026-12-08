import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Articulo } from '../../../models/articulo';
import {
  ETIQUETA_CONSERVACION,
  ETIQUETA_ESTADO_ARTICULO,
  ETIQUETA_GENERO,
  ETIQUETA_TALLA,
} from '../../../models/enums';
import { TipoReporte } from '../../../models/moderacion';
import {
  ArticuloReporteTarget,
  ReportDialog,
  UsuarioReporteTarget,
} from '../../report-dialog/report-dialog';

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
  imports: [RouterLink, ReportDialog],
  selector: 'app-articulo-info',
  styleUrl: './articulo-info.scss',
  templateUrl: './articulo-info.html',
})
export class ArticuloInfo {
  readonly articulo = input.required<Articulo>();
  protected readonly reportDialogOpen = signal(false);
  protected readonly reportSuccess = signal(false);
  protected readonly reportSuccessMessage = signal('');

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

  protected readonly reportArticleTarget = computed<ArticuloReporteTarget>(() => {
    const articulo = this.articulo();
    return {
      id: articulo.id,
      titulo: articulo.titulo,
      imagen: articulo.fotos[0]?.imagen ?? null,
      precio: this.precio(),
      conservacion: this.conservacion(),
    };
  });

  protected readonly reportUserTarget = computed<UsuarioReporteTarget>(() => {
    const articulo = this.articulo();
    return {
      id: articulo.vendedor_id,
      username: articulo.vendedor_username,
      foto: articulo.vendedor_foto,
      valoracion: articulo.vendedor_valoracion_media ?? null,
      numValoraciones: articulo.vendedor_num_valoraciones ?? 0,
    };
  });

  protected openReportDialog(): void {
    if (this.articulo().estado !== 'PUBLICADO') {
      return;
    }
    this.reportSuccess.set(false);
    this.reportDialogOpen.set(true);
  }

  protected closeReportDialog(): void {
    this.reportDialogOpen.set(false);
  }

  protected onReportSubmitted(type: TipoReporte): void {
    this.reportDialogOpen.set(false);
    this.reportSuccessMessage.set(
      type === 'articulo'
        ? 'Tu reporte del artículo se ha enviado correctamente.'
        : 'Tu reporte del usuario se ha enviado correctamente.',
    );
    this.reportSuccess.set(true);
  }
}
