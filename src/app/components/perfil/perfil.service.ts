import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { API_BASE_URL } from '../../config';
import { ArticuloPerfil, UsuarioPropio, UsuarioPublico } from './perfil.models';

interface RespuestaPerfil {
  message: string;
  usuario: UsuarioPropio;
}

interface RespuestaArticulosUsuario {
  message: string;
  articulos: (Omit<ArticuloPerfil, 'fotos'> & { fotos?: ArticuloPerfil['fotos'] })[];
}

/**
 * Datos del perfil (propio y público). Las valoraciones van aparte,
 * en services/valoraciones.service.ts.
 */
@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly http = inject(HttpClient);

  /** GET /api/usuarios/perfil (con token) → { message, usuario }. */
  getPerfilPropio(): Observable<UsuarioPropio> {
    return this.http
      .get<RespuestaPerfil>(`${API_BASE_URL}/usuarios/perfil`)
      .pipe(map(({ usuario }) => usuario));
  }

  /**
   * PENDIENTE EN EL BACK: no existe GET /api/usuarios/:id (perfil público).
   * Mientras tanto solo se conoce el id: el resto de campos van a null y la vista
   * muestra textos genéricos en lugar de datos inventados.
   * Cuando exista, sustituir por la llamada y extraer `usuario` con map().
   */
  getUsuario(id: number): Observable<UsuarioPublico> {
    return of({ id, username: null, foto: null, localizacion: null, creado_en: null });
  }

  /** GET /api/articulos/propios (con token) → array con todos los estados y sus fotos. */
  getMisArticulos(): Observable<ArticuloPerfil[]> {
    return this.http.get<ArticuloPerfil[]>(`${API_BASE_URL}/articulos/propios`);
  }

  /**
   * GET /api/usuarios/:id/articulos → { message, articulos }. Ruta pública; 404 si el
   * usuario no existe.
   * PENDIENTE EN EL BACK: devuelve todos los estados (incluidos borradores) y sin fotos ni
   * categoría. Aquí se filtra a PUBLICADO y las fotos se dejan vacías si no vienen.
   */
  getArticulosPublicados(usuarioId: number): Observable<ArticuloPerfil[]> {
    return this.http
      .get<RespuestaArticulosUsuario>(`${API_BASE_URL}/usuarios/${usuarioId}/articulos`)
      .pipe(
        map(({ articulos }) =>
          articulos
            .filter((a) => a.estado === 'PUBLICADO')
            .map((a) => ({ ...a, fotos: a.fotos ?? [] })),
        ),
      );
  }
}
