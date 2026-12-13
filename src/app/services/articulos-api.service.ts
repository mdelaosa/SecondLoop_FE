import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Articulo } from '../models/articulo';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class ArticulosApiService {
  private readonly http = inject(HttpClient);

  obtenerPorId(id: number): Observable<Articulo> {
    return this.http.get<Articulo>(`${API_BASE_URL}/articulos/${id}`);
  }

  /**
   * GET /api/articulos → artículos publicados con sus fotos (sin envoltorio de respuesta).
   *
   * La bandeja lo usa para resolver la miniatura de todas las conversaciones con una única
   * petición; solo mira `id` y `fotos`, que es lo que el listado garantiza.
   */
  obtenerPublicados(): Observable<Pick<Articulo, 'id' | 'fotos'>[]> {
    return this.http.get<Pick<Articulo, 'id' | 'fotos'>[]>(`${API_BASE_URL}/articulos`);
  }
}
