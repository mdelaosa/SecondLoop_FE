import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, of, switchMap } from 'rxjs';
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
import { ModalConfirmacion } from '../../../shared/modal-confirmacion/modal-confirmacion';
import { ArticulosService } from '../../../services/articulos.service';
import { AuthService } from '../../../services/auth.service';
import { ValoracionesService } from '../../../services/valoraciones.service';
import { ConversacionesService } from '../../../services/conversaciones.service';
import { formatearNota, mediaValoraciones } from '../../../utils/valoraciones';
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

@Component({
  imports: [RouterLink, AccionesArticulo, EstadoBadge, ReportDialog, ModalConfirmacion],
  selector: 'app-articulo-info',
  styleUrl: './articulo-info.scss',
  templateUrl: './articulo-info.html',
})
export class ArticuloInfo {
  private readonly valoracionesService = inject(ValoracionesService);
  private readonly articulosService = inject(ArticulosService);
  private readonly auth = inject(AuthService);
  private readonly conversaciones = inject(ConversacionesService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly articulo = input.required<Articulo>();
  /** El artículo es del usuario logueado: acciones de propietario en vez de