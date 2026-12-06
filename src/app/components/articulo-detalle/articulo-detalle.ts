import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Articulo } from '../../models/articulo';
import { ArticulosApiService } from '../../services/articulos-api.service';
import { ArticuloGaleria } from './galeria/articulo-galeria';
import { ArticuloInfo } from './info/articulo-info';
import { ArticuloSobre } from './sobre/articulo-sobre';

@Component({
  imports: [RouterLink, ArticuloGaleria, ArticuloInfo, ArticuloSobre],
  selector: 'app-articulo-detalle',
  styleUrl: './articulo-detalle.scss',
  templateUrl: './articulo-detalle.html',
})
export class ArticuloDetalle {
  private readonly route = inject(ActivatedRoute);
  private readonly articulosApi = inject(ArticulosApiService);

  protected readonly id = toSignal(this.route.paramMap.pipe(map((p) => Number(p.get('id')))), {
    initialValue: 0,
  });
  protected readonly articulo = signal<Articulo | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly imagenes = computed(() => this.articulo()?.fotos.map((foto) => foto.imagen) ?? []);

  constructor() {
    effect((onCleanup) => {
      const id = this.id();
      this.loading.set(true);
      this.loadError.set(null);

      if (!Number.isSafeInteger(id) || id <= 0) {
        this.loading.set(false);
        this.loadError.set('El identificador del artículo no es válido.');
        return;
      }

      const subscription = this.articulosApi.obtenerPorId(id).subscribe({
        next: (articulo) => {
          this.articulo.set(articulo);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.loadError.set(
            error instanceof HttpErrorResponse && error.status === 404
              ? 'No se encontró este artículo.'
              : 'No se pudo cargar el artículo. Inténtalo de nuevo más tarde.',
          );
        },
      });

      onCleanup(() => subscription.unsubscribe());
    });
  }

}
