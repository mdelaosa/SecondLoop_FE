import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Mensaje } from '../../models/mensaje';
import { AuthService } from '../../services/auth.service';
import { ConversacionesService } from '../../services/conversaciones.service';

@Component({
  imports: [RouterLink],
  selector: 'app-conversacion',
  styleUrl: './conversacion.scss',
  templateUrl: './conversacion.html',
})
export class Conversacion {
  private readonly conversacionesService = inject(ConversacionesService);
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
    void this.cargarMensajes();
  }

  async cargarMensajes(): Promise<void> {
    // Esta consulta es la que marca como leídos los mensajes recibidos del otro participante.
    this.mensajes.set(await this.conversacionesService.obtenerMensajes(this.conversacionId));
    this.cargando.set(false);
  }

  esPropio(mensaje: Mensaje): boolean {
    return mensaje.emisor_id === this.usuarioId();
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
      this.mensajes.update((actuales) => [...actuales, mensaje]);
      campo.value = '';
    } finally {
      this.enviando.set(false);
    }
  }
}
