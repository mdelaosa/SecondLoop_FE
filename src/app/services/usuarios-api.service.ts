import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { UsuarioPublico } from '../components/perfil/perfil.models';
import { API_BASE_URL } from './api-url';

interface RespuestaPerfilPublico {
  message: string;
  usuario: UsuarioPublico;
}

@Injectable({ providedIn: 'root' })
export class UsuariosApiService {
  private readonly http = inject(HttpClient);

  /**
   * GET /api/usuarios/:id → { message, usuario }. Ruta pública.
   * Devuelve solo lo que se puede mostrar de cualquiera: username, foto, localización y
   * fecha de alta (sin nombre real ni email).
   */
  obtenerPerfilPublico(id: number): Observable<UsuarioPublico> {
    return this.http
      .get<RespuestaPerfilPublico>(`${API_BASE_URL}/usuarios/${id}`)
      .pipe(map(({ usuario }) => usuario));
  }
}
