import { Component, DestroyRef, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Notificacion } from '../../models/notificacion';
import { NotificacionesService } from '../../services/notificaciones.service';
import { SocketService } from '../../services/socket.service';

@Component({
  host: {
    '(document:click)': 'clicFuera($event)',
    '(document:keydown.escape)': 'cerrarPanel()',
  },
  imports: [RouterLink],
  selector: 'app-notificaciones',
  styleUrl: './notificaciones.scss',
  templateUrl: './notificaciones.html',
})
export class Notificaciones implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly notificacionesService = inject(NotificacionesService);
  private readonly socketService = inject(SocketService);
  private readonly destroyRef = inject(DestroyRef);

  readonly abierto = signal(false);
  readonly cargando = signal(false);
  readonly notificaciones = signal<Notificacion[]>([]);
  readonly pendientes = computed(
    () => this.notificaciones().filter((notificacion) => notificacion.leido_en === null).length,
  );

  /**
   * Escuchar acá abre el canal: la campanita vive en el navbar, así el socket queda conectado
   * en toda la app y el aviso llega aunque el usuario no esté dentro de un hilo.
   */
  constructor() {
    this.socketService
      .escucharMensajes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.cargar());

    // Al abrir un hilo el servidor marca sus avisos como leídos: hay que releer para que el
    // contador baje sin que el usuario toque la campanita.
    this.socketService
      .escucharNotificacionesLeidas()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.cargar());
  }

  /**
   * La campanita se muestra en el navbar solo con sesión iniciada, así que pedir acá las
   * notificaciones deja el contador a la vista sin que el usuario tenga que abrir el panel.
   */
  ngOnInit(): void {
    void this.cargar();
  }

  async alternarPanel(): Promise<void> {
    this.abierto.update((abierto) => !abierto);

    if (this.abierto()) {
      await this.cargar();
    }
  }

  /** Un clic fuera de la campanita cierra el panel, como cualquier desplegable. */
  clicFuera(event: MouseEvent): void {
    if (this.abierto() && !this.host.nativeElement.contains(event.target as Node)) {
      this.abierto.set(false);
    }
  }

  cerrarPanel(): void {
    this.abierto.set(false);
  }

  /**
   * Ruta a la que lleva la notificación, según de qué avise.
   *
   * Un mensaje lleva a su hilo y una venta al artículo vendido. Cuando haya otros tipos,
   * se agregan acá.
   */
  destino(notificacion: Notificacion): string | null {
    if (notificacion.tipo === 'MENSAJE' && notificacion.referencia_id != null) {
      return `/mensajes/${notificacion.referencia_id}`;
    }

    if (notificacion.tipo === 'VENTA' && notificacion.referencia_id != null) {
      return `/articulo/${notificacion.referencia_id}`;
    }

    return null;
  }

  async marcarLeida(notificacion: Notificacion): Promise<void> {
    const actualizada = await this.notificacionesService.marcarLeida(notificacion.id);

    this.notificaciones.update((notificaciones) =>
      notificaciones.map((item) => (item.id === actualizada.id ? actualizada : item)),
    );
  }

  async marcarTodasLeidas(): Promise<void> {
    await this.notificacionesService.marcarTodasLeidas();
    await this.cargar();
  }

  formatearFecha(creado_en: string): string {
    const fecha = new Date(creado_en);
    const dia = fecha.getDate().toString().padStart(2, '0');
    const mes = (fecha.getMonth() + 1).toString().padStart(2, '0');

    return `${dia}/${mes}/${fecha.getFullYear()}`;
  }

  private async cargar(): Promise<void> {
    this.cargando.set(true);

    try {
      this.notificaciones.set(await this.notificacionesService.obtenerNotificaciones());
    } catch {
      // Si falla, la campanita se queda sin contador; no es motivo para romper el navbar.
    } finally {
      this.cargando.set(false);
    }
  }
}
