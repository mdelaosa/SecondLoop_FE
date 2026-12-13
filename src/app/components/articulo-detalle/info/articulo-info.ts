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
  /** El artículo es del usuario logueado: acciones de propietario en vez de contactar. */
  readonly esPropio = input(false);

  readonly articuloActualizado = output<Articulo>();
  readonly articuloEliminado = output<number>();

  protected readonly reportDialogOpen = signal(false);
  protected readonly confirmandoCompra = signal(false);
  protected readonly comprando = signal(false);
  protected readonly compraRealizada = signal(false);
  protected readonly errorCompra = signal<string | null>(null);

  /** Moderadores y administradores no compran; el visitante sin sesión sí ve el botón. */
  protected readonly mostrarAccionesComprador = computed(
    () => !this.auth.estaAutenticado() || this.auth.rol() === 'USUARIO',
  );
  protected readonly reportSuccess = signal(false);
  protected readonly reportSuccessMessage = signal('');
  protected readonly abriendoConversacion = signal(false);
  protected readonly errorContacto = signal<string | null>(null);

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
      valoracion: mediaValoraciones(this.valoracionesVendedor()),
      numValoraciones: this.numValoraciones(),
    };
  });

  protected abrirCompra(): void {
    if (this.articulo().estado !== 'PUBLICADO' || this.esPropio() || this.comprando()) {
      return;
    }
    if (!this.auth.estaAutenticado()) {
      void this.router.navigate(['/login']);
      return;
    }
    if (this.auth.rol() !== 'USUARIO') {
      return;
    }
    this.errorCompra.set(null);
    this.confirmandoCompra.set(true);
  }

  protected cancelarCompra(): void {
    this.confirmandoCompra.set(false);
  }

  protected confirmarCompra(): void {
    if (
      !this.confirmandoCompra() ||
      this.comprando() ||
      this.esPropio() ||
      this.articulo().estado !== 'PUBLICADO' ||
      !this.auth.estaAutenticado() ||
      this.auth.rol() !== 'USUARIO'
    ) {
      return;
    }
    this.confirmandoCompra.set(false);
    this.comprando.set(true);
    this.articulosService
      .comprar(this.articulo().id)
      .pipe(
        finalize(() => this.comprando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (articulo) => {
          this.compraRealizada.set(true);
          this.articuloActualizado.emit(articulo);
        },
        error: (error: unknown) => {
          let mensaje: string | null = null;
          if (error instanceof HttpErrorResponse) {
            mensaje =
              error.status === 0
                ? 'No se ha podido conectar con el servidor.'
                : (error.error?.message ?? null);
          }
          this.errorCompra.set(mensaje ?? 'No se ha podido completar la compra. Inténtalo de nuevo.');
        },
      });
  }

  protected async preguntarAlVendedor(): Promise<void> {
    if (this.articulo().estado !== 'PUBLICADO' || this.esPropio() || this.abriendoConversacion()) {
      return;
    }

    if (!this.auth.estaAutenticado()) {
      await this.router.navigateByUrl('/login');
      return;
    }

    if (this.auth.rol() !== 'USUARIO') {
      return;
    }

    this.abriendoConversacion.set(true);
    this.errorContacto.set(null);
    try {
      const conversacion = await this.conversaciones.iniciarConversacion(this.articulo().id);
      const navegacionCompletada = await this.router.navigate(['/mensajes', conversacion.id]);
      if (!navegacionCompletada) {
        this.errorContacto.set('No se pudo abrir la conversación. Inténtalo de nuevo.');
      }
    } catch {
      this.errorContacto.set('No se pudo abrir la conversación. Inténtalo de nuevo.');
    } finally {
      this.abriendoConversacion.set(false);
    }
  }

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
