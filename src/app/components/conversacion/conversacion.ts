import { Component, DestroyRef, inject, signal } from '@angular/core';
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

  readonly mensajes = signal<Mensaje[]>([]);
  readonly cargando = signal(true);
  readonly enviando = signal(false);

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
    // Esta consulta es la que marca como leídos los mensajes recibidos del otro participante.
    const historial = await this.conversacionesService.obtenerMensajes(this.conversacionId);

    // Un mensaje puede llegar por socket mientras la consulta está en vuelo: se conserva al final.
    this.mensajes.update((actuales) => {
      const enHistorial = new Set(historial.map((mensaje) => mensaje.id));
      return [...historial, ...actuales.filter((mensaje) => !enHistorial.has(mensaje.id))];
    });
    this.cargando.set(false);
  }

  esPropio(mensaje: Mensaje): boolean {
    return mensaje.emisor_id === this.usuarioId();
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

  hora(marca: string): string {
    return this.formatoHora.format(new Date(marca));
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
