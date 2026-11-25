import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config';

const CLAVE_TOKEN = 'secondloop_token';

interface RespuestaLogin {
  message: string;
  token: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenActual = signal<string | null>(localStorage.getItem(CLAVE_TOKEN));

  readonly token = this.tokenActual.asReadonly();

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

    this.tokenActual.set(respuesta.token);
    localStorage.setItem(CLAVE_TOKEN, respuesta.token);
  }

  logout(): void {
    this.tokenActual.set(null);
    localStorage.removeItem(CLAVE_TOKEN);
  }

  estaAutenticado(): boolean {
    return this.tokenActual() !== null;
  }
}
