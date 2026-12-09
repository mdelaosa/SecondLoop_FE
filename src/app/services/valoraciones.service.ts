import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../config';
import { Valoracion } from '../models/valoracion';

interface RespuestaValoraciones {
  message: string;
  valoraciones: Valoracion[];
}

@Injectable({ providedIn: 'root' })
export class ValoracionesService {
  private readonly http = inject(HttpClient);

  /**
   * GET /api/valoraciones/usuarios/:id → { message, valoraciones }. Ruta pública.
   * Contrato: el endpoint NO pagina y devuelve solo la lista (sin media). La media se
   * calcula en el front con todas las valoraciones (ver utils/valoraciones.ts); si el back
   * empezara a paginar, habría que pedirle la media (AVG) porque la del front saldría
   * solo de una página.
   * El back no ordena: se ordenan aquí, de la más reciente a la más antigua.
   */
  getDeUsuario(usuarioId: number): Observable<Valoracion[]> {
    return this.http
      .get<RespuestaValoraciones>(`${API_BASE_URL}/valoraciones/usuarios/${usuarioId}`)
      .pipe(
        map(({ valoraciones }) =>
          [...valoraciones].sort((a, b) => b.creado_en.localeCompare(a.creado_en)),
        ),
      );
  }
}
