import { Component, DestroyRef, computed, inject, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { Articulo, ArticuloComprado, ArticuloFavorito } from '../../models/articulo';
import { ArticuloService } from '../../services/articulo.service';
import { ETIQUETA_GENERO, ETIQUETA_TALLA } from '../../models/enums';
import { TipoReporte } from '../../models/moderacion';
import { AccionesArticulo } from '../../shared/acciones-articulo/acciones-articulo';
import { EstadoBadge } from '../../shared/estado-badge/estado-badge';
import { ReportDialog, UsuarioReporteTarget } from '../report-dialog/report-dialog';
import { EditarPerfil } from './editar-perfil/editar-perfil';
import { ArticuloPerfil, Usuario, UsuarioPropio, Valoracion } from './perfil.models';
import { PerfilService } from './perfil.service';
import { ValoracionesService } from '../../services/valoraciones.service';
import { ArticuloFormModalService } from '../../services/articulo-form-modal.service';
import { AuthSessionService } from '../../services/auth-session.service';
import { formatearNota, mediaValoraciones, puntuaciones } from '../../utils/valoraciones';

type Pestana = 'armario' | 'valoraciones' | 'favoritos' | 'comprados';

interface DatosPerfil {
  usuario: Usuario;
  articulos: ArticuloPerfil[];
  valoraciones: Valoracion[];
  favoritos: ArticuloFavorito[];
  errorFavoritos: string | null;
  comprados: ArticuloComprado[];
  errorComprados: string | null;
}

const formatoPrecio = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

@Component({
  selector: 'app-perfil',
  imports: [RouterLink, AccionesArticulo, EstadoBadge, ReportDialog, EditarPerfil],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class Perfil {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly perfilService = inject(PerfilService);
  private readonly articuloService = inject(ArticuloService);
  private readonly valoracionesService = inject(ValoracionesService);
  private readonly sesion = inject(AuthSessionService);
  protected readonly formularioArticulo = inject(ArticuloFormModalService);

  /** true en /perfil, false en /usuarios/:id (definido en app.routes.ts). */
  readonly esPropio = this.route.snapshot.data['propio'] === true;

  readonly pestana = signal<Pestana>('armario');
  readonly editarPerfilOpen = signal(false);
  readonly reportDialogOpen = signal(false);
  readonly reportSuccess = signal(false);
  readonly reportSuccessMessage = signal('');

  /** undefined mientras carga; null si el back falla o el usuario no existe. */
  private readonly datos = toSignal<DatosPerfil | null>(
    this.esPropio
      ? this.perfilService.getPerfilPropio().pipe(
          switchMap((usuario) => this.cargar(usuario, this.perfilService.getMisArticulos(), true)),
          catchError(() => of(null)),
        )
      : this.route.paramMap.pipe(
          map((params) => Number(params.get('id'))),
          switchMap((id) =>
            this.perfilService.getUsuario(id).pipe(
              switchMap((usuario) =>
                this.cargar(usuario, this.perfilService.getArticulosPublicados(id), false),
              ),
              catchError(() => of(null)),
            ),
          ),
        ),
  );

  readonly cargando = computed(() => this.datos() === undefined);
  readonly error = computed(() => this.datos() === null);

  /** Copia editable: "Editar perfil" la actualiza sin recargar la página. */
  readonly usuario = linkedSignal(() => this.datos()?.usuario);
  /** Copia editable: las acciones del propietario la actualizan sin recargar la lista. */
  readonly articulos = linkedSignal(() => this.datos()?.articulos ?? []);
  readonly valoraciones = computed(() => this.datos()?.valoraciones ?? []);
  readonly favoritos = linkedSignal(() => this.datos()?.favoritos ?? []);
  readonly errorCargaFavoritos = computed(() => this.datos()?.errorFavoritos ?? null);
  readonly comprados = computed(() => this.datos()?.comprados ?? []);
  readonly errorCargaComprados = computed(() => this.datos()?.errorComprados ?? null);
  readonly errorAccionFavorito = signal<string | null>(null);
  readonly favoritosPendientes = signal<Set<number>>(new Set());

  /** Solo existe en el perfil propio; nunca se pide en el público. */
  readonly usuarioPropio = computed(() =>
    this.esPropio ? (this.usuario() as UsuarioPropio | undefined) : undefined,
  );

  readonly nombreCorto = computed(() => {
    const u = this.usuario();
    if (!u) return '';
    return this.usuarioPropio()?.nombre ?? u.username.split(' ')[0];
  });

  private readonly puntuaciones = computed(() => puntuaciones(this.valoraciones()));

  readonly numValoraciones = computed(() => this.puntuaciones().length);

  /** Media calculada en el front a partir de las valoraciones; null si no hay ninguna. */
  readonly media = computed(() => mediaValoraciones(this.valoraciones()));

  readonly reportUserTarget = computed<UsuarioReporteTarget | null>(() => {
    const user = this.usuario();
    if (!user) {
      return null;
    }
    return {
      id: user.id,
      username: user.username,
      foto: user.foto,
      valoracion: this.media(),
      numValoraciones: this.numValoraciones(),
    };
  });

  /** Reparto de puntuaciones 5→1 para el resumen. */
  readonly resumen = computed(() => {
    const p = this.puntuaciones();
    const total = p.length || 1;
    return [5, 4, 3, 2, 1].map((estrellas) => {
      const cantidad = p.filter((n) => Math.round(n) === estrellas).length;
      return { estrellas, cantidad, porcentaje: (cantidad / total) * 100 };
    });
  });

  readonly etiquetaGenero = ETIQUETA_GENERO;
  readonly etiquetaTalla = ETIQUETA_TALLA;

  iniciales(nombre: string): string {
    return nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }

  formatoNota(nota: number): string {
    return formatearNota(nota);
  }

  anio(fechaIso: string): number {
    return new Date(fechaIso).getFullYear();
  }

  fecha(fechaIso: string): string {
    return new Date(fechaIso).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  precio(precio: number | string): string {
    return formatoPrecio.format(Number(precio));
  }

  fotoPrincipal(a: ArticuloPerfil): string | null {
    return a.fotos[0]?.imagen ?? null;
  }

  estrellas(puntuacion: number | string): string {
    const n = Math.round(Number(puntuacion));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  /**
   * Sustituye el artículo por el que devuelve el PATCH. Se mezcla con el actual por si
   * la respuesta no trae los campos del listado (fotos, categoría).
   */
  actualizarArticulo(actualizado: Articulo): void {
    this.articulos.update((lista) =>
      lista.map((a) => (a.id === actualizado.id ? { ...a, ...actualizado } : a)),
    );
  }

  quitarArticulo(id: number): void {
    this.articulos.update((lista) => lista.filter((a) => a.id !== id));
  }

  quitarFavorito(id: number): void {
    if (!this.esPropio || this.favoritosPendientes().has(id)) return;

    this.errorAccionFavorito.set(null);
    this.favoritosPendientes.update((ids) => new Set(ids).add(id));
    this.articuloService
      .toggleFavorito(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() =>
          this.favoritosPendientes.update((ids) => {
            const next = new Set(ids);
            next.delete(id);
            return next;
          }),
        ),
      )
      .subscribe({
        next: ({ isFavorite }) => {
          if (!isFavorite) this.favoritos.update((lista) => lista.filter((a) => a.id !== id));
        },
        error: () =>
          this.errorAccionFavorito.set('No se pudo quitar el artículo de favoritos. Inténtalo de nuevo.'),
      });
  }

  /**
   * Se mezcla con el usuario actual por si la respuesta del PUT no trae todos los
   * campos del perfil (p. ej. creado_en).
   */
  protected onPerfilGuardado(actualizado: UsuarioPropio): void {
    this.usuario.update((u) => (u ? { ...u, ...actualizado } : actualizado));
    const { nombre, apellidos, username, foto } = actualizado;
    this.sesion.updateProfile({ nombre, apellidos, username, foto });
    this.editarPerfilOpen.set(false);
  }

  protected openUserReport(): void {
    if (this.esPropio || !this.reportUserTarget()) {
      return;
    }
    this.reportSuccess.set(false);
    this.reportDialogOpen.set(true);
  }

  protected onReportSubmitted(type: TipoReporte): void {
    this.reportDialogOpen.set(false);
    this.reportSuccessMessage.set(
      type === 'usuario'
        ? 'Tu reporte del usuario se ha enviado correctamente.'
        : 'Tu reporte del artículo se ha enviado correctamente.',
    );
    this.reportSuccess.set(true);
  }

  private cargar(
    usuario: Usuario,
    articulos$: Observable<ArticuloPerfil[]>,
    incluirPrivados: boolean,
  ) {
    const favoritos$ = incluirPrivados
      ? this.articuloService.getFavoritos().pipe(
          map((favoritos) => ({ favoritos, errorFavoritos: null })),
          catchError(() =>
            of({
              favoritos: [] as ArticuloFavorito[],
              errorFavoritos: 'No se pudieron cargar tus favoritos.',
            }),
          ),
        )
      : of({ favoritos: [] as ArticuloFavorito[], errorFavoritos: null });

    const comprados$ = incluirPrivados
      ? this.articuloService.getComprados().pipe(
          map((comprados) => ({ comprados, errorComprados: null })),
          catchError(() =>
            of({
              comprados: [] as ArticuloComprado[],
              errorComprados: 'No se pudieron cargar tus compras.',
            }),
          ),
        )
      : of({ comprados: [] as ArticuloComprado[], errorComprados: null });

    return forkJoin({
      articulos: articulos$,
      valoraciones: this.valoracionesService.getDeUsuario(usuario.id),
      favoritos: favoritos$,
      comprados: comprados$,
    }).pipe(
      map(({ articulos, valoraciones, favoritos, comprados }): DatosPerfil => ({
        usuario,
        articulos,
        valoraciones,
        ...favoritos,
        ...comprados,
      })),
    );
  }
}
