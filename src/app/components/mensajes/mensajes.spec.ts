import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { vi } from 'vitest';
import { Conversacion } from '../../models/conversacion';
import { Mensaje } from '../../models/mensaje';
import { ArticuloService } from '../../services/articulo.service';
import { AuthService } from '../../services/auth.service';
import { ConversacionesService } from '../../services/conversaciones.service';
import { SocketService } from '../../services/socket.service';
import { Mensajes } from './mensajes';

const conversacion = (id: number, ultimo_mensaje_sin_leer: number): Conversacion => ({
  id,
  articulo_id: id,
  comprador_id: 1,
  vendedor_id: 2,
  creado_en: '2026-01-01T00:00:00Z',
  articulo_titulo: `Artículo ${id}`,
  interlocutor_username: 'vendedor',
  ultimo_mensaje_sin_leer,
});

describe('Mensajes: indicador de mensajes sin leer', () => {
  const mensajes = new Subject<Mensaje>();
  const obtenerConversaciones = vi.fn<() => Promise<Conversacion[]>>();

  beforeEach(() => {
    obtenerConversaciones.mockReset();
    obtenerConversaciones.mockResolvedValue([conversacion(1, 1), conversacion(2, 0)]);
    TestBed.configureTestingModule({
      imports: [Mensajes],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { usuarioId: signal(1) } },
        { provide: ArticuloService, useValue: { getAll: () => of([]) } },
        { provide: ConversacionesService, useValue: { obtenerConversaciones } },
        { provide: SocketService, useValue: { escucharMensajes: () => mensajes.asObservable() } },
      ],
    });
  });

  it('muestra el punto solo cuando el último mensaje recibido está sin leer', async () => {
    const fixture = TestBed.createComponent(Mensajes);
    await fixture.whenStable();
    fixture.detectChanges();

    const filas = (fixture.nativeElement as HTMLElement).querySelectorAll('.mensaje-item');
    expect(filas[0].querySelector('[aria-label="Mensajes sin leer"]')).not.toBeNull();
    expect(filas[1].querySelector('[aria-label="Mensajes sin leer"]')).toBeNull();
  });

  it('actualiza los puntos al llegar un mensaje y al volver a cargar la bandeja', async () => {
    const fixture = TestBed.createComponent(Mensajes);
    await fixture.whenStable();
    fixture.detectChanges();

    obtenerConversaciones.mockResolvedValue([conversacion(1, 1), conversacion(2, 1)]);
    mensajes.next({
      id: 1,
      mensaje: 'Hola',
      enviado_en: '2026-01-01T00:00:00Z',
      leido_en: null,
      conversacion_id: 2,
      emisor_id: 2,
    });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.mensaje-no-leido')).toHaveLength(2);

    obtenerConversaciones.mockResolvedValue([conversacion(1, 0), conversacion(2, 1)]);
    await fixture.componentInstance.cargarConversaciones();
    fixture.detectChanges();
    const filas = (fixture.nativeElement as HTMLElement).querySelectorAll('.mensaje-item');
    expect(filas[0].querySelector('.mensaje-no-leido')).toBeNull();
    expect(filas[1].querySelector('.mensaje-no-leido')).not.toBeNull();
  });

  it('no sustituye la lista más reciente por una respuesta anterior retrasada', async () => {
    const fixture = TestBed.createComponent(Mensajes);
    await fixture.whenStable();
    let resolverAnterior!: (conversaciones: Conversacion[]) => void;
    obtenerConversaciones
      .mockReturnValueOnce(new Promise((resolve) => (resolverAnterior = resolve)))
      .mockResolvedValueOnce([conversacion(1, 1)]);

    const anterior = fixture.componentInstance.cargarConversaciones();
    await fixture.componentInstance.cargarConversaciones();
    resolverAnterior([conversacion(1, 0)]);
    await anterior;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.mensaje-no-leido')).not.toBeNull();
  });
});
