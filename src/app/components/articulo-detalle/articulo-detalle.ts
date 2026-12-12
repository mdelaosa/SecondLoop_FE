import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, catchError, finalize, switchMap, tap } from 'rxjs';
import { Articulo } from '../../models/articulo';
import { ArticuloService } from '../../services/articulo.service';
import { AuthService } from '../../services/auth.service';
import { ArticuloGaleria } from './galeria/articulo-galeria';
import { ArticuloInfo } from './info/articulo-info';
import { ArticuloSobre } from './sobre/articulo-sobre';

@Component({
  imports: [RouterLink, ArticuloGaleria, ArticuloInfo, ArticuloSobre],
  selector: 'app-articulo-detalle',
  styleUrl: './articulo-detalle.scss',
  templateUrl: './articulo-detalle.html',
})
export class ArticuloDetalle implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly articuloService = inject(ArticuloService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  protected readonly articulo = signal<Articulo | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);

  protected readonly imagenes = computed(
    () => this.articulo()?.fotos.map((foto) => foto.imagen) ?? [],
  );

  /** Solo decide qué se pinta; quién puede hacer qué lo valida el back. */
  protected readonly esPropio = computed(() => {
    const usuarioId = this.auth.usuarioId();
    return usuarioId !== null && this.articulo()?.vendedor_id === usuarioId;
  });
  
  protected readonly puedeMarcarFavorito = computed(
    () =>
      this.auth.estaAutenticado() && this.auth.rol() === 'USUARIO' && !this.esPropio(),
  );

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = Number(params.get('id'));
          this.articulo.set(null);
          this.loadError.set(null);
          this.loading.set(true);

          if (!Number.isSafeInteger(id) || id < 1) {
            this.loadError.set('El identificador del artículo no es válido.');
            this.loading.set(false);
            return EMPTY;
          }

          return this.articuloService.getById(id).pipe(
            tap((articulo) => this.articulo.set(articulo)),
            catchError((error: unknown) => {
              this.loadError.set(
                error instanceof HttpErrorResponse && error.status === 404
                  ? 'No se encontró este artículo.'
                  : 'No se pudo cargar el artículo solicitado.',
              );
              return EMPTY;
            }),
            finalize(() => this.loading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }
  /** Sustituye el artículo por el que devuelve el PATCH, conservando lo que no traiga. */
  protected actualizarArticulo(actualizado: Articulo): void {
    this.articulo.update((actual) => (actual ? { ...actual, ...actualizado } : actualizado));
  }

  protected articuloEliminado(): void {
    void this.router.navigate(['/perfil']);
  }
}
