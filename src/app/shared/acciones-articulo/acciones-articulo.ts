import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  ACCIONES_POR_ESTADO,
  ACCION_PRINCIPAL_POR_ESTADO,
  AccionArticulo,
  CONFIRMACION_ACCION,
  ESTADO_DESTINO,
  ETIQUETAS_ACCION,
  puedeEditar,
} from '../../models/acciones-articulo';
import { Articulo } from '../../models/articulo';
import { EstadoArticulo } from '../../models/enums';
import { ArticulosApiService } from '../../services/articulos-api.service';
import { ArticulosService } from '../../services/articulos.service';
import { ArticuloForm } from '../articulo-form/articulo-form';
import { ModalConfirmacion } from '../modal-confirmacion/modal-confirmacion';

/** Lo mínimo que necesita el menú: vale para el detalle y para las tarjetas del perfil. */
export interface ArticuloConEstado {
  id: number;
  estado: EstadoArticulo;
}

/**
 * Acciones del propietario según el estado del artículo.
 * - tarjeta: solo el menú de tres puntos, con todas las acciones.
 * - detalle: la acción principal como botón y el resto en el menú.
 * Si el estado no tiene acciones (EN_REVISION, RETIRADO, VENDIDO) no pinta nada.
 */
@Component({
  selector: 'app-acciones-articulo',
  imports: [ModalConfirmacion, ArticuloForm],
  templateUrl: './acciones-articulo.html',
  styleUrl: './acciones-articulo.scss',
  host: {
    '(document:pointerdown)': 'cerrarSiFuera($event)',
    '(document:keydown.escape)': 'menuAbierto.set(false)',
  },
})
export class AccionesArticulo {
  private readonly articulosService = inject(ArticulosService);
  private readonly articulosApi = inject(ArticulosApiService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly articulo = input.required<ArticuloConEstado>();
  readonly modo = input<'tarjeta' | 'detalle'>('tarjeta');

  /** Artículo tal como lo devuelve el PATCH. */
  readonly articuloActualizado = output<Articulo>();
  /** Id del artículo eliminado. */
  readonly articuloEliminado = output<number>();

  protected readonly etiquetas = ETIQUETAS_ACCION;
  protected readonly menuAbierto = signal(false);
  protected readonly enCurso = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Acción a la espera de que el usuario la confirme en el modal. */
  protected readonly pendiente = signal<AccionArticulo | null>(null);
  /** Artículo completo cargado para el modal de edición. */
  protected readonly enEdicion = signal<Articulo | null>(null);

  protected readonly confirmacion = computed(() => {
    const accion = this.pendiente();
    return accion ? (CONFIRMACION_ACCION[accion] ?? null) : null;
  });

  protected readonly principal = computed(() =>
    this.modo() === 'detalle' ? ACCION_PRINCIPAL_POR_ESTADO[this.articulo().estado] : null,
  );

  protected readonly accionesMenu = computed(() =>
    ACCIONES_POR_ESTADO[this.articulo().estado].filter((accion) => accion !== this.principal()),
  );

  protected alternarMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  /** pointerdown y no click: el contenedor corta la propagación del click. */
  protected cerrarSiFuera(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.menuAbierto.set(false);
    }
  }

  protected elegir(accion: AccionArticulo): void {
    this.menuAbierto.set(false);
    this.error.set(null);

    if (CONFIRMACION_ACCION[accion]) {
      this.pendiente.set(accion);
      return;
    }
    this.ejecutar(accion);
  }

  protected confirmar(): void {
    const accion = this.pendiente();
    this.pendiente.set(null);
    if (accion) {
      this.ejecutar(accion);
    }
  }

  private ejecutar(accion: AccionArticulo): void {
    const id = this.articulo().id;

    if (this.enCurso()) {
      return;
    }

    if (accion === 'EDITAR') {
      this.abrirEdicion(id);
      return;
    }

    this.enCurso.set(true);

    if (accion === 'ELIMINAR') {
      this.articulosService
        .eliminar(id)
        .pipe(
          finalize(() => this.enCurso.set(false)),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe({
          next: () => this.articuloEliminado.emit(id),
          error: (error) => this.mostrarError(error),
        });
      return;
    }

    this.articulosService
      .cambiarEstado(id, ESTADO_DESTINO[accion])
      .pipe(
        finalize(() => this.enCurso.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (articulo) => this.articuloActualizado.emit(articulo),
        error: (error) => this.mostrarError(error),
      });
  }

  /** La tarjeta solo trae un resumen: el modal necesita el artículo completo. */
  private abrirEdicion(id: number): void {
    // EN_REVISION, RETIRADO y VENDIDO no ofrecen "Editar", pero se comprueba igualmente.
    if (!puedeEditar(this.articulo().estado)) {
      this.error.set('Este artículo no se puede editar en su estado actual.');
      return;
    }
    this.enCurso.set(true);
    this.articulosApi
      .obtenerPorId(id)
      .pipe(
        finalize(() => this.enCurso.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (articulo) =>
          puedeEditar(articulo.estado)
            ? this.enEdicion.set(articulo)
            : this.error.set('Este artículo no se puede editar en su estado actual.'),
        error: (error) => this.mostrarError(error),
      });
  }

  protected edicionGuardada(articulo: Articulo): void {
    this.enEdicion.set(null);
    this.articuloActualizado.emit(articulo);
  }

  private mostrarError(error: unknown): void {
    let mensaje: string | null = null;
    if (error instanceof HttpErrorResponse) {
      mensaje =
        error.status === 0
          ? 'No se ha podido conectar con el servidor.'
          : (error.error?.message ?? null);
    }
    this.error.set(mensaje ?? 'No se ha podido completar la acción. Inténtalo de nuevo.');
  }
}
