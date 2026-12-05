import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config';
import { EstadoDestino } from '../models/acciones-articulo';
import { Articulo } from '../models/articulo';

/**
 * Acciones del propietario sobre sus artículos.
 * El token lo añade authInterceptor (sin prefijo `Bearer`).
 */
@Injectable({ providedIn: 'root' })
export class ArticulosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/articulos`;

  /**
   * PATCH /api/articulos/:id/estado → 200 con el artículo actualizado.
   * Errores con { message }: 403 (no es tuyo), 404, 409 (transición no permitida).
   * PENDIENTE EN EL BACK: contrato acordado, endpoint aún sin confirmar.
   */
  cambiarEstado(id: number, estado: EstadoDestino): Observable<Articulo> {
    return this.http.patch<Articulo>(`${this.baseUrl}/${id}/estado`, { estado });
  }

  /** DELETE /api/articulos/:id → 200/204. 409 si el artículo tiene reportes. */
  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
