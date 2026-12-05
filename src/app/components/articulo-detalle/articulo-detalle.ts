import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ArticuloGaleria } from './galeria/articulo-galeria';
import { ArticuloInfo } from './info/articulo-info';
import { ArticuloSobre } from './sobre/articulo-sobre';
import { ARTICULO_MOCK } from './articulo-mock';
import { Articulo } from '../../models/articulo';
import { AuthService } from '../../services/auth.service';

@Component({
  imports: [RouterLink, ArticuloGaleria, ArticuloInfo, ArticuloSobre],
  selector: 'app-articulo-detalle',
  styleUrl: './articulo-detalle.scss',
  templateUrl: './articulo-detalle.html',
})
export class ArticuloDetalle {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  /** :id de la ruta /articulo/:id. */
  protected readonly id = toSignal(this.route.paramMap.pipe(map((p) => Number(p.get('id')))), {
    initialValue: 0,
  });

  // TODO: sustituir por el servicio de artículos (GET /api/articulos/:id) cuando esté en develop.
  protected readonly articulo = signal(ARTICULO_MOCK);

  protected readonly imagenes = computed(() => this.articulo().fotos.map((f) => f.imagen));

  /** Solo decide qué se pinta; quién puede hacer qué lo valida el back. */
  protected readonly esPropio = computed(() => {
    const usuarioId = this.auth.usuarioId();
    return usuarioId !== null && this.articulo().vendedor_id === usuarioId;
  });

  /** Sustituye el artículo por el que devuelve el PATCH, conservando lo que no traiga. */
  protected actualizarArticulo(actualizado: Articulo): void {
    this.articulo.update((actual) => ({ ...actual, ...actualizado }));
  }

  protected articuloEliminado(): void {
    this.router.navigate(['/perfil']);
  }
}
