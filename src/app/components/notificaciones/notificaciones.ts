import { Component, computed, inject, signal } from '@angular/core';
import { Notificacion } from '../../models/notificacion';
import { NotificacionesService } from '../../services/notificaciones.service';

@Component({
  imports: [],
  selector: 'app-notificaciones',
  styleUrl: './notificaciones.scss',
  templateUrl: './notificaciones.html',
})
export class Notificaciones {
  private readonly notificacionesService = inject(NotificacionesService);

  readonly abierto = signal(false);
  readonly cargando = signal(false);
  readonly notificaciones = signal<Notificacion[]>([]);
  readonly pendientes = computed(
    () => this.notificaciones().filter((notificacion) => notificacion.leido_en === null).length,
  );

  async alternarPanel(): Promise<void> {
    this.abierto.update((abierto) => !abierto);

    if (this.abierto()) {
      await this.cargar();
    }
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
    } finally {
      this.cargando.set(false);
    }
  }
}
