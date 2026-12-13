import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../../config';
import { ArticuloPerfil, DatosEditablesPerfil, UsuarioPropio, UsuarioPublico } from './perfil.models';

interface RespuestaPerfil<T> {
  message: string;
  usuario: T;
}

interface RespuestaArticulosUsuario {
  message: string;
  articulos: ArticuloPerfil[];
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
      .get<RespuestaPerfil<UsuarioPropio>>(`${API_BASE_URL}/usuarios/perfil`)
      .pipe(map(({ usuario }) => usuario));
  }

  /**
   * PUT /api/usuarios/perfil (con token) → { message, usuario }. El back solo cambia
   * nombre, apellidos, username, email y foto; 400 si el username o el email ya existen.
   */
  actualizarPerfil(datos: DatosEditablesPerfil): Observable<UsuarioPropio> {
    return this.http
      .put<RespuestaPerfil<UsuarioPropio>>(`${API_BASE_URL}/usuarios/perfil`, datos)
      .pipe(map(({ usuario }) => usuario));
  }

  /**
   * PUT /api/usuarios/perfil en multipart: los datos y la foto nueva en el campo
   * `imagenes`, como en el registro. No se fija Content-Type: el navegador pone el
   * boundary del FormData.
   */
  actualizarPerfilConFoto(
    datos: Omit<DatosEditablesPerfil, 'foto'>,
    foto: File,
  ): Observable<UsuarioPropio> {
    const cuerpo = new FormData();
    Object.entries(datos).forEach(([campo, valor]) => cuerpo.append(campo, valor));
    cuerpo.append('imagenes', foto);
    return this.http
      .put<RespuestaPerfil<UsuarioPropio>>(`${API_BASE_URL}/usuarios/perfil`, cuerpo)
      .pipe(map(({ usuario }) => usuario));
  }

  /**
   * GET /api/usuarios/:id → { message, usuario }. Ruta pública con solo los datos
   * públicos; 404 si el usuario no existe o está desactivado.
   */
  getUsuario(id: number): Observable<UsuarioPublico> {
    return this.http
      .get<RespuestaPerfil<UsuarioPublico>>(`${API_BASE_URL}/usuarios/${id}`)
      .pipe(map(({ usuario }) => usuario));
  }

  /** GET /api/articulos/propios (con token) → array con todos los estados y sus fotos. */
  getMisArticulos(): Observable<ArticuloPerfil[]> {
    return this.http.get<ArticuloPerfil[]>(`${API_BASE_URL}/articulos/propios`);
  }

  /**
   * GET /api/usuarios/:id/articulos → { message, articulos }. Ruta pública: solo
   * PUBLICADO, con categoría y fotos, del más reciente al más antiguo. 404 si el
   * usuario no existe.
   */
  getArticulosPublicados(usuarioId: number): Observable<ArticuloPerfil[]> {
    return this.http
      .get<RespuestaArticulosUsuario>(`${API_BASE_URL}/usuarios/${usuarioId}/articulos`)
      .pipe(map(({ articulos }) => articulos));
  }
}
