import { Component, DestroyRef, ElementRef, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Conversacion as ConversacionDelHilo } from '../../models/conversacion';
import { ETIQUETA_CONSERVACION } from '../../models/enums';
import { Mensaje } from '../../models/mensaje';
import { TipoReporte } from '../../models/moderacion';
import { Valoracion } from '../../models/valoracion';
import { ArticuloService } from '../../services/articulo.service';
import { AuthService } from '../../services/auth.service';
import { ConversacionesService } from '../../services/conversaciones.service';
import { SocketService } from '../../services/socket.service';
import { UsuariosApiService } from '../../services/usuarios-api.service';
import { ValoracionesService } from '../../services/valoraciones.service';
import { urlImagen } from '../../utils/imagen';
import { formatearNota, mediaValoraciones } from '../../utils/valoraciones';
import {
  ArticuloReporteTarget,
  ReportDialog,
  UsuarioReporteTarget,
} from '../report-dialog/report-dialog';

const formatoPrecio = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Prenda de la que trata el hilo, tal y como la pinta la cabecera. */
interface ArticuloDelHilo {
  id: number;
  titulo: string;
  foto: string | null;
  /** null hasta que llega el detalle: sin precio ni conservación no se puede reportar. */
  precio: string | null;
  conservacion: string | null;
}

/** La otra persona del hilo, tal y como la presenta el bloque del inicio. */
interface Interlocutor {
  id: number;
  username: string;
  foto: string | null;
}

@Component({
  host: {
    '(document:click)': 'clicFuera($event)',
    '(document:keydown.escape)': 'cerrarMenu()',
  },
  imports: [RouterLink, ReportDialog],
  selector: 'app-conversacion',
  styleUrl: './conversacion.scss',
  templateUrl: './conversacion.html',
})
export class Conversacion {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly conversacionesService = inject(ConversacionesService);
  private readonly articulosApi = inject(ArticuloService);
  private readonly usuariosApi = inject(UsuariosApiService);
  private readonly valoracionesService = inject(ValoracionesService);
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
  readonly articulo = signal<ArticuloDelHilo | null>(null);
  readonly interlocutor = signal<Interlocutor | null>(null);

  /** Inicial del nombre, para cuando el interlocutor no tiene foto. */
  readonly inicial = computed(() => {
    const nombre = this.interlocutor()?.username?.trim() ?? '';
    return nombre ? nombre[0].toUpperCase() : '';
  });
  /** null mientras se piden: así no parpadea "Sin valoraciones" y luego la media. */
  readonly valoraciones = signal<Valoracion[] | null>(null);
  readonly fotoArticuloRota = signal(false);
  readonly fotoInterlocutorRota = signal(false);
  readonly cargando = signal(true);
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly errorEnvio = signal<string | null>(null);
  readonly menuAbierto = signal(false);
  readonly dialogoReporte = signal(false);
  readonly tipoReporte = signal<TipoReporte>('usuario');
  readonly reportSuccess = signal(false);
  readonly reportSuccessMessage = signal('');

  /** El hilo es de una prenda mía: ni se reporta la prenda ni a mí mismo. */
  readonly articuloPropio = computed(() => {
    const yo = this.usuarioId();
    const conversacion = this.conversacionEnBandeja();
    return yo !== null && conversacion !== null && conversacion.vendedor_id === yo;
  });

  /** Sin la conversación resuelta no hay a quién ni qué reportar, y en mi prenda tampoco. */
  readonly mostrarMenu = computed(
    () => this.conversacionEnBandeja() !== null && !this.articuloPropio(),
  );

  /** Targets del diálogo de reporte, tal y como los espera `ReportDialog`. */
  readonly reporteUsuario = computed<UsuarioReporteTarget | null>(() => {
    const persona = this.interlocutor();

    if (!persona) {
      return null;
    }

    const valoraciones = this.valoraciones() ?? [];

    return {
      id: persona.id,
      username: persona.username,
      foto: persona.foto,
      valoracion: mediaValoraciones(valoraciones),
      numValoraciones: valoraciones.length,
    };
  });

  readonly reporteArticulo = computed<ArticuloReporteTarget | null>(() => {
    const articulo = this.articulo();

    if (!articulo || articulo.precio === null || articulo.conservacion === null) {
      return null;
    }

    return {
      id: articulo.id,
      titulo: articulo.titulo,
      imagen: articulo.foto,
      precio: articulo.precio,
      conservacion: articulo.conservacion,
    };
  });

  /** Nota media del interlocutor, con el mismo formato que el perfil y el detalle. */
  readonly nota = computed(() => {
    const media = mediaValoraciones(this.valoraciones() ?? []);
    return media === null ? null : formatearNota(media);
  });

  /** La conversación se busca una sola vez: la usan la cabecera del artículo y el interlocutor. */
  private conversacionPedida: Promise<ConversacionDelHilo | null> | null = null;
  private readonly conversacionEnBandeja = signal<ConversacionDelHilo | null>(null);

  constructor() {
    this.socketService.unirse(this.conversacionId);
    this.destroyRef.onDestroy(() => this.socketService.salir(this.conversacionId));

    this.socketService
      .escucharMensajes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((mensaje) => this.agregarMensaje(mensaje));

    void this.cargarMensajes();
    void this.cargarArticulo();
    void this.cargarInterlocutor();
  }

  /**
   * Conversación del hilo, sacada de la bandeja.
   *
   * El historial de mensajes no dice a qué artículo pertenece ni con quién se habla, y la
   * bandeja es la única consulta que trae `articulo_id`, el título y el username del otro.
   * Se memoiza para que los dos bloques compartan una sola petición.
   */
  private conversacionGuardada(): Promise<ConversacionDelHilo | null> {
    this.conversacionPedida ??= this.conversacionesService
      .obtenerConversaciones()
      .then((conversaciones) => {
        const encontrada =
          conversaciones.find((guardada) => guardada.id === this.conversacionId) ?? null;
        this.conversacionEnBandeja.set(encontrada);
        return encontrada;
      })
      .catch(() => null);

    return this.conversacionPedida;
  }

  /**
   * Cabecera del hilo: la prenda sobre la que se está hablando.
   */
  async cargarArticulo(): Promise<void> {
    const conversacion = await this.conversacionGuardada();

    if (!conversacion) {
      return;
    }

    // Con el título de la bandeja la cabecera ya sirve aunque el detalle no llegue.
    this.articulo.set({
      id: conversacion.articulo_id,
      titulo: conversacion.articulo_titulo ?? `Prenda #${conversacion.articulo_id}`,
      foto: null,
      precio: null,
      conservacion: null,
    });

    try {
      const detalle = await firstValueFrom(this.articulosApi.getById(conversacion.articulo_id));
      this.articulo.set({
        id: detalle.id,
        titulo: detalle.titulo,
        foto: urlImagen(detalle.fotos[0]?.imagen),
        precio: formatoPrecio.format(Number(detalle.precio)),
        conservacion: ETIQUETA_CONSERVACION[detalle.estado_conservacion],
      });
    } catch {
      // La cabecera es contexto del hilo: si falla, la conversación sigue funcionando.
    }
  }

  /**
   * Persona con la que se habla, para el bloque del inicio del hilo.
   *
   * El username ya viene en la bandeja; el avatar y las valoraciones son las dos únicas
   * peticiones nuevas, una por dato. Ninguna de las dos puede romper la conversación.
   */
  async cargarInterlocutor(): Promise<void> {
    const conversacion = await this.conversacionGuardada();
    const yo = this.usuarioId();

    if (!conversacion || yo === null) {
      return;
    }

    const id =
      yo === conversacion.comprador_id ? conversacion.vendedor_id : conversacion.comprador_id;

    this.interlocutor.set({
      id,
      username: conversacion.interlocutor_username ?? `Usuario #${id}`,
      foto: null,
    });

    void this.cargarAvatar(id);
    void this.cargarValoraciones(id);
  }

  private async cargarAvatar(id: number): Promise<void> {
    try {
      const usuario = await firstValueFrom(this.usuariosApi.obtenerPerfilPublico(id));
      this.interlocutor.update((actual) =>
        actual ? { ...actual, username: usuario.username, foto: urlImagen(usuario.foto) } : actual,
      );
    } catch {
      // Sin avatar queda el círculo neutro: el nombre ya está puesto.
    }
  }

  private async cargarValoraciones(id: number): Promise<void> {
    try {
      this.valoraciones.set(await firstValueFrom(this.valoracionesService.getDeUsuario(id)));
    } catch {
      // Sin valoraciones el bloque dice "Sin valoraciones" y el hilo sigue igual.
      this.valoraciones.set([]);
    }
  }

  marcarFotoInterlocutorRota(): void {
    this.fotoInterlocutorRota.set(true);
  }

  alternarMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  /** Un clic fuera del menú lo cierra, como cualquier desplegable. */
  clicFuera(evento: MouseEvent): void {
    if (this.menuAbierto() && !this.host.nativeElement.contains(evento.target as Node)) {
      this.menuAbierto.set(false);
    }
  }

  /** Abre el diálogo de reporte ya apuntando a la prenda o a la persona. */
  abrirReporte(tipo: TipoReporte): void {
    this.cerrarMenu();
    this.reportSuccess.set(false);
    this.tipoReporte.set(tipo);
    this.dialogoReporte.set(true);
  }

  cerrarReporte(): void {
    this.dialogoReporte.set(false);
  }

  /** Mismo cierre y misma confirmación que el detalle del artículo y el perfil. */
  onReportSubmitted(tipo: TipoReporte): void {
    this.dialogoReporte.set(false);
    this.reportSuccessMessage.set(
      tipo === 'articulo'
        ? 'Tu reporte del artículo se ha enviado correctamente.'
        : 'Tu reporte del usuario se ha enviado correctamente.',
    );
    this.reportSuccess.set(true);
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
