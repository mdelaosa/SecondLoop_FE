import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Conversacion } from '../../models/conversacion';
import { AuthService } from '../../services/auth.service';
import { ConversacionesService } from '../../services/conversaciones.service';
import { SocketService } from '../../services/socket.service';

@Component({
  imports: [RouterLink],
  selector: 'app-mensajes',
  styleUrl: './mensajes.scss',
  templateUrl: './mensajes.html',
})
export class Mensajes {
  private readonly conversacionesService = inject(ConversacionesService);
  private readonly socketService = inject(SocketService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly usuarioId = inject(AuthService).usuarioId;
  private readonly formatoFecha = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
  });

  readonly conversaciones = signal<Conversacion[]>([]);
  readonly cargando = signal(true);

  constructor() {
    // Cada mensaje que llega a la bandeja recarga la lista, así la conversación afectada
    // vuelve a ordenarse arriba sin recargar la página.
    this.socketService
      .escucharMensajes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.cargarConversaciones());

    void this.cargarConversaciones();
  }

  async cargarConversaciones(): Promise<void> {
    this.conversaciones.set(await this.conversacionesService.obtenerConversaciones());
    this.cargando.set(false);
  }

  /**
   * Nombre con el que se muestra la prenda en la bandeja.
   *
   * El back manda el título real; si no viene (una conversación recién creada), queda el id
   * para no dejar la fila vacía.
   */
  tituloArticulo(conversacion: Conversacion): string {
    return conversacion.articulo_titulo ?? `Prenda #${conversacion.articulo_id}`;
  }

  /**
   * Nombre público del otro participante del hilo.
   *
   * Igual que el título: si el back no lo manda, se cae al identificador, que es lo único
   * que la conversación trae por sí sola.
   */
  otroParticipante(conversacion: Conversacion): string {
    if (conversacion.interlocutor_username) {
      return conversacion.interlocutor_username;
    }

    const usuarioId = this.usuarioId();

    if (usuarioId === null) {
      return '';
    }

    return usuarioId === conversacion.comprador_id
      ? `Vendedor #${conversacion.vendedor_id}`
      : `Comprador #${conversacion.comprador_id}`;
  }

  fecha(marca: string): string {
    return this.formatoFecha.format(new Date(marca));
  }
}
