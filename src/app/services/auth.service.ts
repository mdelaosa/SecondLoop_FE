import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config';
import { Rol } from '../models/rol';
import { tokenVigente } from '../utils/token';

const CLAVE_TOKEN = 'token';
const CLAVE_TOKEN_ANTERIOR = 'secondloop_token';

interface RespuestaLogin {
  message: string;
  token: string;
}

interface RespuestaPerfil {
  message: string;
  usuario: { id: number; rol: Rol };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenActual = signal<string | null>(
    localStorage.getItem(CLAVE_TOKEN) ?? localStorage.getItem(CLAVE_TOKEN_ANTERIOR),
  );
  private readonly rolActual = signal<Rol | null>(null);

  readonly token = this.tokenActual.asReadonly();
  readonly rol = this.rolActual.asReadonly();

  readonly usuarioId = computed<number | null>(() => {
    const carga = this.tokenActual()?.split('.')[1];

    if (!carga) {
      return null;
    }

    try {
      // El payload se decodifica, no se verifica: el servidor sigue siendo la autoridad.
      const { id } = JSON.parse(atob(carga.replace(/-/g, '+').replace(/_/g, '/')));

      return typeof id === 'number' ? id : null;
    } catch {
      return null;
    }
  });

  async login(email: string, password: string): Promise<void> {
    const respuesta = await firstValueFrom(
      this.http.post<RespuestaLogin>(`${API_BASE_URL}/auth/login`, { email, password }),
    );

    this.setAuthenticated(respuesta.token, null);

    await this.cargarPerfil();
  }

  setAuthenticated(token: string, rol: Rol | null): void {
    this.tokenActual.set(token);
    this.rolActual.set(rol);
    localStorage.setItem(CLAVE_TOKEN, token);
    localStorage.removeItem(CLAVE_TOKEN_ANTERIOR);
  }

  /**
   * Trae el rol del usuario autenticado.
   *
   * El token solo viaja con el `id`, así que el rol se pide al servidor. Si el servidor
   * rechaza el token la sesión se descarta entera, pero un fallo pasajero (un 500, o
   * quedarse sin red al recargar) no puede echar al usuario de su propia sesión.
   */
  async cargarPerfil(): Promise<void> {
    if (this.tokenActual() === null) {
      this.rolActual.set(null);

      return;
    }

    try {
      const { usuario } = await firstValueFrom(
        this.http.get<RespuestaPerfil>(`${API_BASE_URL}/usuarios/perfil`),
      );

      this.rolActual.set(usuario.rol);
    } catch (error) {
      // 401 y 403 significan que el token ya no vale; el resto, que el servidor tuvo un mal día.
      if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
        this.logout();

        return;
      }

      this.rolActual.set(null);
    }
  }

  logout(): void {
    this.tokenActual.set(null);
    this.rolActual.set(null);
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_TOKEN_ANTERIOR);
  }

  estaAutenticado(): boolean {
    const token = this.tokenActual();
    return token !== null && tokenVigente(token);
  }
}
