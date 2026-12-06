import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config';
import { Notificacion } from '../models/notificacion';

interface RespuestaNotificaciones {
  message: string;
  notificaciones: Notificacion[];
}

interface RespuestaNotificacion {
  message: string;
  notificacion: Notificacion;
}

interface RespuestaMarcadas {
  message: string;
  marcadas: number;
}

@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private readonly http = inject(HttpClient);

  async obtenerNotificaciones(): Promise<Notificacion[]> {
    const respuesta = await firstValueFrom(
      this.http.get<RespuestaNotificaciones>(`${API_BASE_URL}/notificaciones`),
    );

    return respuesta.notificaciones;
  }

  async marcarLeida(id: number): Promise<Notificacion> {
    const respuesta = await firstValueFrom(
      this.http.patch<RespuestaNotificacion>(`${API_BASE_URL}/notificaciones/${id}/leer`, {}),
    );

    return respuesta.notificacion;
  }

  async marcarTodasLeidas(): Promise<number> {
    const respuesta = await firstValueFrom(
      this.http.patch<RespuestaMarcadas>(`${API_BASE_URL}/notificaciones/leer-todas`, {}),
    );

    return respuesta.marcadas;
  }
}
