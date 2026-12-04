import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config';
import { Conversacion } from '../models/conversacion';
import { Mensaje } from '../models/mensaje';

interface RespuestaConversaciones {
  message: string;
  conversaciones: Conversacion[];
}

interface RespuestaConversacion {
  message: string;
  conversacion: Conversacion;
}

interface RespuestaMensajes {
  message: string;
  mensajes: Mensaje[];
}

interface RespuestaMensaje {
  message: string;
  mensaje: Mensaje;
}

@Injectable({ providedIn: 'root' })
export class ConversacionesService {
  private readonly http = inject(HttpClient);

  async obtenerConversaciones(): Promise<Conversacion[]> {
    const respuesta = await firstValueFrom(
      this.http.get<RespuestaConversaciones>(`${API_BASE_URL}/conversaciones`),
    );

    return respuesta.conversaciones;
  }

  async iniciarConversacion(articulo_id: number): Promise<Conversacion> {
    const respuesta = await firstValueFrom(
      this.http.post<RespuestaConversacion>(`${API_BASE_URL}/conversaciones`, { articulo_id }),
    );

    return respuesta.conversacion;
  }

  async obtenerMensajes(conversacion_id: number): Promise<Mensaje[]> {
    // Leer el historial marca como leídos los mensajes recibidos del otro participante.
    const respuesta = await firstValueFrom(
      this.http.get<RespuestaMensajes>(
        `${API_BASE_URL}/conversaciones/${conversacion_id}/mensajes`,
      ),
    );

    return respuesta.mensajes;
  }

  async enviarMensaje(conversacion_id: number, mensaje: string): Promise<Mensaje> {
    const respuesta = await firstValueFrom(
      this.http.post<RespuestaMensaje>(
        `${API_BASE_URL}/conversaciones/${conversacion_id}/mensajes`,
        { mensaje },
      ),
    );

    return respuesta.mensaje;
  }
}
