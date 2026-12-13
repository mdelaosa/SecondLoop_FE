import { Injectable, InjectionToken, inject, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../config';
import { Mensaje } from '../models/mensaje';
import { AuthService } from './auth.service';

// Los nombres viajan tal cual entre los dos repos: los exporta SecondLoop_BE/src/socket/eventos.js.
const EVENTOS = {
  CONVERSACION_UNIRSE: 'conversacion:unirse',
  MENSAJE: 'mensaje:nuevo',
  NOTIFICACIONES_LEIDAS: 'notificaciones:leidas',
  NOTIFICACION_NUEVA: 'notificacion:nueva',
};

// El socket se monta sobre el mismo servidor que la API, que cuelga de /api.
const URL_SOCKET = API_BASE_URL.replace('/api', '');

// El cliente de Socket.io entra por inyección para que las pruebas puedan sustituirlo sin
// depender del orden en que el runner cargue los módulos.
export const CREAR_SOCKET = new InjectionToken<
  (url: string, opciones: { auth: { token: string } }) => Socket
>('crearSocket', { providedIn: 'root', factory: () => io });

@Injectable({ providedIn: 'root' })
export class SocketService {
  private readonly authService = inject(AuthService);
  private readonly crearSocket = inject(CREAR_SOCKET);
  private readonly conexionAbierta = signal(false);
  private readonly mensajes = new Subject<Mensaje>();
  private readonly notificaciones = new Subject<void>();
  private readonly conversaciones = new Set<number>();
  private socket: Socket | null = null;

  readonly conectado = this.conexionAbierta.asReadonly();

  /**
   * Devuelve los mensajes que llegan por el socket y abre la conexión si es la primera vez.
   *
   * El servicio se crea con la aplicación, así que no conecta al construirse: un invitado
   * tampoco tiene token con el que hacer el handshake.
   *
   * @returns Flujo con cada mensaje nuevo que el servidor emite a este usuario.
   */
  escucharMensajes(): Observable<Mensaje> {
    this.conectar();

    return this.mensajes.asObservable();
  }

  /**
   * Avisa cuando cambian las notificaciones en el servidor: se leyeron las de un hilo o
   * llegó una nueva que no es un mensaje (p. ej. le han comprado un artículo).
   *
   * El contador de la campanita se arma con lo que el cliente ya tiene cargado, así que sin
   * este aviso no reflejaría esos cambios hasta que el usuario abriera el panel.
   *
   * @returns Flujo que emite una vez por cada cambio en las notificaciones.
   */
  escucharNotificacionesLeidas(): Observable<void> {
    this.conectar();

    return this.notificaciones.asObservable();
  }

  /**
   * Pide al servidor entrar en la sala de una conversación.
   *
   * La sala queda anotada aunque la conexión todavía no exista o esté caída, porque el
   * servidor olvida las salas en cada reconexión y hay que volver a pedirlas.
   *
   * @param conversacionId - Conversación que el usuario quiere seguir en vivo.
   * @returns Nada.
   */
  unirse(conversacionId: number): void {
    this.conversaciones.add(conversacionId);

    const socket = this.conectar();

    if (socket?.connected) {
      socket.emit(EVENTOS.CONVERSACION_UNIRSE, conversacionId);
    }
  }

  /**
   * Deja de seguir una conversación desde este cliente.
   *
   * El canal de tiempo real no tiene evento de salida, así que el socket sigue en la sala
   * hasta que la conexión se cierre; al olvidar la conversación deja de pedirse al reconectar.
   *
   * @param conversacionId - Conversación que se cierra en pantalla.
   * @returns Nada.
   */
  salir(conversacionId: number): void {
    this.conversaciones.delete(conversacionId);
  }

  /**
   * Cierra la conexión y olvida las salas.
   *
   * Se llama al cerrar sesión: el socket viaja con el token de quien lo abrió, así que
   * reutilizarlo después de un cambio de usuario dejaría al nuevo escuchando las salas del anterior.
   *
   * @returns Nada.
   */
  desconectar(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.conversaciones.clear();
    this.conexionAbierta.set(false);
  }

  private conectar(): Socket | null {
    if (this.socket) {
      return this.socket;
    }

    const token = this.authService.token();

    if (!token) {
      return null;
    }

    // El handshake lleva el JWT crudo, el mismo que viaja en la cabecera de la API.
    const socket = this.crearSocket(URL_SOCKET, { auth: { token } });

    // El servidor une el socket a `usuario:<id>` al conectar, así que la bandeja recibe sus
    // eventos sin pedir ninguna sala.
    socket.on('connect', () => {
      this.conexionAbierta.set(true);
      this.conversaciones.forEach((id) => socket.emit(EVENTOS.CONVERSACION_UNIRSE, id));
    });

    socket.on('disconnect', () => this.conexionAbierta.set(false));
    socket.on(EVENTOS.MENSAJE, (mensaje: Mensaje) => this.mensajes.next(mensaje));
    socket.on(EVENTOS.NOTIFICACIONES_LEIDAS, () => this.notificaciones.next());
    socket.on(EVENTOS.NOTIFICACION_NUEVA, () => this.notificaciones.next());

    this.socket = socket;

    return socket;
  }
}
