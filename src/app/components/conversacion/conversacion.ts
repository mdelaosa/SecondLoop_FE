import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Mensaje } from '../../models/mensaje';
import { AuthService } from '../../services/auth.service';
import { ConversacionesService } from '../../services/conversaciones.service';
import { SocketService } from '../../services/socket.service';

@Component({
  imports: [RouterLink],
  selector: 'app-conversacion',
  styleUrl: './conversacion.scss',
  templateUrl: './conversacion.html',
})
export class Conversacion {
  private readonly conversacionesService = inject(ConversacionesService);
  private readonly socketService = inject(SocketService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly conversacionId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  private readonly usuarioId = inject(AuthService).usuarioId;
  private readonly formatoHora = new Intl.DateTimeFormat('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });

  private readonly formatoDia = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
  });

  readonly mensajes = signal<Mensaje[]>([]);
  readonly cargando = signal(true);
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly errorEnvio = signal<string | null>(null);

  constructor() {
    this.socketService.unirse(this.conversacionId);
    this.destroyRef.onDestroy(() => this.socketService.salir(this.conversacionId));

    this.socketService
      .escucharMensajes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((mensaje) => this.agregarMensaje(mensaje));

    void this.cargarMensajes();
  }

  async cargarMensajes(): Promise<void> {
    this.error.set(null);

    try {
      // Esta consulta es la que marca como leídos los mensajes recibidos del otro participante.
      const historial = await this.conversacionesService.obtenerMensajes(this.conversacionId);

      // Un mensaje puede llegar por socket mientras la consulta está en vuelo: se conserva al final.
      this.mensajes.update((actuales) => {
        const enHistorial = new Set(historial.map((mensaje) => mensaje.id));
        return [...historial, ...actuales.filter((mensaje) => !enHistorial.has(mensaje.id))];
      });
    } catch (fallo) {
      // Si la conversación no existe o no es tuya, la pantalla tiene que decirlo: antes se
      // quedaba en "Cargando mensajes…" para siempre.
      this.error.set(this.mensajeDeError(fallo));
    } finally {
      this.cargando.set(false);
    }
  }

  private mensajeDeError(fallo: unknown): string {
    const status = fallo instanceof HttpErrorResponse ? fallo.status : 0;

    if (status === 404) {
      return 'Esta conversación no existe o ya no está disponible.';
    }

    if (status === 403) {
      return 'No participas en esta conversación.';
    }

    return 'No se pudieron cargar los mensajes. Vuelve a intentarlo.';
  }

  esPropio(mensaje: Mensaje): boolean {
    return mensaje.emisor_id === this.usuarioId();
  }

  /**
   * Nombre de quien escribió el mensaje.
   *
   * El back manda el username del emisor; si no viene (por ejemplo con datos viejos en
   * memoria), queda un genérico para no mostrar la etiqueta vacía.
   */
  autor(mensaje: Mensaje): string {
    return mensaje.emisor_username ?? 'La otra persona';
  }

  private agregarMensaje(mensaje: Mensaje): void {
    if (mensaje.conversacion_id !== this.conversacionId) {
      return;
    }

    // Quien envía también recibe su mensaje por la sala de la conversación: el id lo deduplica.
    this.mensajes.update((actuales) =>
      actuales.some((guardado) => guardado.id === mensaje.id) ? actuales : [...actuales, mensaje],
    );
  }

  /**
   * Fecha y hora del mensaje, según cuándo se envió.
   *
   * Con solo la hora no se distingue un mensaje de hoy de uno de la semana pasada, así que
   * fuera del día de hoy agregamos el día.
   */
  hora(marca: string): string {
    const fecha = new Date(marca);
    const hoy = new Date();
    const ayer = new Date(hoy);
    ayer.setDate(hoy.getDate() - 1);

    if (fecha.toDateString() === hoy.toDateString()) {
      return this.formatoHora.format(fecha);
    }

    if (fecha.toDateString() === ayer.toDateString()) {
      return `Ayer · ${this.formatoHora.format(fecha)}`;
    }

    return `${this.formatoDia.format(fecha)} · ${this.formatoHora.format(fecha)}`;
  }

  async enviar(evento: Event, campo: HTMLTextAreaElement): Promise<void> {
    evento.preventDefault();
    const texto = campo.value.trim();

    if (!texto || this.enviando()) {
      return;
    }

    this.enviando.set(true);

    try {
      const mensaje = await this.conversacionesService.enviarMensaje(this.conversacionId, texto);
      this.agregarMensaje(mensaje);
      campo.value = '';
      this.errorEnvio.set(null);
    } catch {
      // El texto queda en el campo para no perderlo.
      this.errorEnvio.set('No se pudo enviar el mensaje. Inténtalo otra vez.');
    } finally {
      this.enviando.set(false);
    }
  }

  enviarConEnter(evento: Event, campo: HTMLTextAreaElement): void {
    // Con Mayúsculas se respeta el salto de línea; sin ella, Enter envía.
    if ((evento as KeyboardEvent).shiftKey) {
      return;
    }

    void this.enviar(evento, campo);
  }
}
