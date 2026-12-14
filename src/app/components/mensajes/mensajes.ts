import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Conversacion } from '../../models/conversacion';
import { EstadoArticulo } from '../../models/enums';
import { ArticuloService } from '../../services/articulo.service';
import { AuthService } from '../../services/auth.service';
import { ConversacionesService } from '../../services/conversaciones.service';
import { SocketService } from '../../services/socket.service';
import { urlImagen } from '../../utils/imagen';
import { EstadoBadge } from '../../shared/estado-badge/estado-badge';

@Component({
  imports: [RouterLink, EstadoBadge],
  selector: 'app-mensajes',
  styleUrl: './mensajes.scss',
  templateUrl: './mensajes.html',
})
export class Mensajes {
  private readonly conversacionesService = inject(ConversacionesService);
  private readonly articulosApi = inject(ArticuloService);
  private readonly socketService = inject(SocketService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly usuarioId = inject(AuthService).usuarioId;
  private readonly formatoFecha = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
  });

  readonly conversaciones = signal<Conversacion[]>([]);
  private readonly fotos = signal<ReadonlyMap<number, string | null>>(new Map());
  private readonly fotosRotas = signal<ReadonlySet<number>>(new Set());
  private ultimaCarga = 0;
  readonly cargando = signal(true);

  constructor() {
    // Cada mensaje que llega a la bandeja recarga la lista, así la conversación afectada
    // vuelve a ordenarse arriba sin recargar la página.
    this.socketService
      .escucharMensajes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.cargarConversaciones());

    void this.cargarConversaciones();
    void this.cargarFotos();
  }

  async cargarConversaciones(): Promise<void> {
    const carga = ++this.ultimaCarga;
    const conversaciones = await this.conversacionesService.obtenerConversaciones();
    if (carga !== this.ultimaCarga) return;
    this.conversaciones.set(conversaciones);
    this.cargando.set(false);
  }

  /**
   * Miniaturas de la bandeja.
   *
   * La lista de conversaciones no trae la foto del artículo, así que se resuelve con una
   * sola petición al listado de artículos y se indexa por `articulo_id`. Una prenda que ya
   * no está publicada no viene en ese listado: esa fila se queda con el recuadro neutro.
   */
  private async cargarFotos(): Promise<void> {
    try {
      const articulos = await firstValueFrom(this.articulosApi.getAll());
      this.fotos.set(
        new Map(articulos.map((articulo) => [articulo.id, urlImagen(articulo.fotos[0]?.imagen)])),
      );
    } catch {
      // Sin miniaturas la bandeja sigue funcionando: cada fila cae al recuadro neutro.
    }
  }

  fotoArticulo(conversacion: Conversacion): string | null {
    if (this.fotosRotas().has(conversacion.id)) {
      return null;
    }

    // La conversación ya trae la foto de su artículo, y vale para cualquier estado: una prenda
    // vendida o retirada sigue mostrando su miniatura. El mapa del catálogo queda como respaldo
    // mientras el back no exponga ese campo.
    return (
      urlImagen(conversacion.articulo_foto) ?? this.fotos().get(conversacion.articulo_id) ?? null
    );
  }

  /** Estado que se muestra en la fila: solo cuando la prenda ya no está publicada. */
  estadoNoDisponible(conversacion: Conversacion): EstadoArticulo | null {
    const estado = conversacion.articulo_estado;
    return estado && estado !== 'PUBLICADO' ? estado : null;
  }

  /** La fila guarda la foto del artículo: si el navegador no la encuentra, se descarta. */
  marcarFotoRota(conversacionId: number): void {
    this.fotosRotas.update((rotas) => new Set(rotas).add(conversacionId));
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
