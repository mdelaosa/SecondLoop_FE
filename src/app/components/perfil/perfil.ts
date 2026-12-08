import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, map, switchMap } from 'rxjs';
import { ETIQUETA_ESTADO_ARTICULO, ETIQUETA_GENERO, ETIQUETA_TALLA } from '../../models/enums';
import { TipoReporte } from '../../models/moderacion';
import { ReportDialog, UsuarioReporteTarget } from '../report-dialog/report-dialog';
import { ArticuloPerfil, Usuario, UsuarioPropio, Valoracion } from './perfil.models';
import { PerfilService } from './perfil.service';

type Pestana = 'armario' | 'valoraciones';

interface DatosPerfil {
  usuario: Usuario;
  articulos: ArticuloPerfil[];
  valoraciones: Valoracion[];
}

const formatoPrecio = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

@Component({
  selector: 'app-perfil',
  imports: [RouterLink, ReportDialog],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class Perfil {
  private readonly route = inject(ActivatedRoute);
  private readonly perfilService = inject(PerfilService);

  /** true en /perfil, false en /usuarios/:id (definido en app.routes.ts). */
  readonly esPropio = this.route.snapshot.data['propio'] === true;

  readonly pestana = signal<Pestana>('armario');
  readonly reportDialogOpen = signal(false);
  readonly reportSuccess = signal(false);
  readonly reportSuccessMessage = signal('');

  private readonly datos = toSignal(
    this.esPropio
      ? this.perfilService
          .getPerfilPropio()
          .pipe(switchMap((usuario) => this.cargar(usuario, this.perfilService.getMisArticulos())))
      : this.route.paramMap.pipe(
          map((params) => Number(params.get('id'))),
          switchMap((id) =>
            this.perfilService
              .getUsuario(id)
              .pipe(switchMap((usuario) => this.cargar(usuario, this.perfilService.getArticulosPublicados(id)))),
          ),
        ),
  );

  readonly usuario = computed(() => this.datos()?.usuario);
  readonly articulos = computed(() => this.datos()?.articulos ?? []);
  readonly valoraciones = computed(() => this.datos()?.valoraciones ?? []);

  /** Solo existe en el perfil propio; nunca se pide en el público. */
  readonly usuarioPropio = computed(() =>
    this.esPropio ? (this.usuario() as UsuarioPropio | undefined) : undefined,
  );

  readonly nombreCorto = computed(() => {
    const u = this.usuario();
    if (!u) return '';
    return this.usuarioPropio()?.nombre ?? u.username.split(' ')[0];
  });

  /** Puntuaciones como número: el back manda el DECIMAL como texto ("5.00"). */
  private readonly puntuaciones = computed(() => this.valoraciones().map((v) => Number(v.puntuacion)));

  readonly numValoraciones = computed(() => this.puntuaciones().length);

  // feature/reportes has no public GET /usuarios/:id; do not show mock profile data as real.
  readonly reportUserTarget = computed<UsuarioReporteTarget | null>(() => {
    const user = this.usuario();
    if (!user) {
      return null;
    }
    return {
      id: user.id,
      username: null,
      foto: null,
      valoracion: null,
      numValoraciones: 0,
    };
  });

  /** Media calculada en el front a partir de las valoraciones; null si no hay ninguna. */
  readonly media = computed(() => {
    const p = this.puntuaciones();
    return p.length ? p.reduce((suma, n) => suma + n, 0) / p.length : null;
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

  readonly etiquetaEstado = ETIQUETA_ESTADO_ARTICULO;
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
    return nota.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  anio(fechaIso: string): number {
    return new Date(fechaIso).getFullYear();
  }

  fecha(fechaIso: string): string {
    return new Date(fechaIso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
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

  private cargar(usuario: Usuario, articulos$: ReturnType<PerfilService['getMisArticulos']>) {
    return forkJoin({
      articulos: articulos$,
      valoraciones: this.perfilService.getValoraciones(usuario.id),
    }).pipe(map(({ articulos, valoraciones }): DatosPerfil => ({ usuario, articulos, valoraciones })));
  }
}
