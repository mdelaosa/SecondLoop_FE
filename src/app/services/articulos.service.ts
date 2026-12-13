import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config';
import { EstadoDestino, EstadoGuardado } from '../models/acciones-articulo';
import { Articulo, Foto } from '../models/articulo';
import { EstadoConservacion, Genero, Talla } from '../models/enums';

/** Campos de texto de un artículo al crearlo o editarlo. */
export interface DatosArticulo {
  titulo: string;
  descripcion: string;
  precio: number;
  categoria_id: number;
  genero: Genero;
  talla: Talla;
  estado_conservacion: EstadoConservacion;
  marca: string | null;
  /** Nunca otro estado desde el formulario. */
  estado: EstadoGuardado;
}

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

  /**
   * POST /api/articulos/:id/comprar → 200 con el artículo ya VENDIDO.
   * El back avisa al vendedor con una notificación. Errores con { message }:
   * 403 (es tuyo o no eres USUARIO), 404, 409 (ya no está publicado).
   */
  comprar(id: number): Observable<Articulo> {
    return this.http.post<Articulo>(`${this.baseUrl}/${id}/comprar`, {});
  }

  /**
   * POST /api/articulos (multipart/form-data, el back usa Multer).
   * No se fija Content-Type: el navegador pone el boundary del FormData.
   */
  crear(datos: FormData): Observable<Articulo> {
    return this.http.post<Articulo>(this.baseUrl, datos);
  }

  /** PUT /api/articulos/:id. Solo JSON: esta ruta del back no pasa por Multer. */
  editar(id: number, datos: DatosArticulo): Observable<Articulo> {
    return this.http.put<Articulo>(`${this.baseUrl}/${id}`, datos);
  }

  /** POST /api/articulos/:id/fotos (multipart, campo `imagenes`) → 201 con las fotos. */
  anadirFotos(id: number, datos: FormData): Observable<Foto[]> {
    return this.http.post<Foto[]>(`${this.baseUrl}/${id}/fotos`, datos);
  }

  /** DELETE /api/articulos/:id/fotos/:idFoto → { fotoId }. */
  eliminarFoto(id: number, idFoto: number): Observable<unknown> {
    return this.http.delete(`${this.baseUrl}/${id}/fotos/${idFoto}`);
  }

  /** DELETE /api/articulos/:id → 200/204. 409 si el artículo tiene reportes. */
  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
