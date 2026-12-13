import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../config';
import { vi } from 'vitest';
import { Valoracion } from '../../models/valoracion';
import type { Rol } from '../../models/rol';
import { AuthService } from '../../services/auth.service';
import { ReportesApiService } from '../../services/reportes-api.service';
import { ArticuloDetalle } from './articulo-detalle';
import { ArticuloInfo } from './info/articulo-info';
import { ARTICULO_MOCK } from './articulo-mock';

const PROVIDERS = [provideRouter([]), provideHttpClient(), provideHttpClientTesting()];

const moderationApi = {
  createReport: vi.fn().mockResolvedValue(undefined),
};

/** Responde a GET /api/valoraciones/usuarios/:id con puntuaciones en texto, como el back. */
function responderValoraciones(vendedorId: number, notas: string[]): void {
  const valoraciones: Valoracion[] = notas.map((puntuacion, i) => ({
    id: i + 1,
    puntuacion,
    comentario: null,
    creado_en: '2026-01-01T00:00:00Z',
    receptor_id: vendedorId,
    emisor_id: 10 + i,
    emisor_username: `usuario${10 + i}`,
    emisor_foto: null,
  }));
  TestBed.inject(HttpTestingController)
    .expectOne(`${API_BASE_URL}/valoraciones/usuarios/${vendedorId}`)
    .flush({ message: 'ok', valoraciones });
}

async function crearInfo(articulo: object, esPropio = false, notas: string[] = []) {
  await TestBed.configureTestingModule({
    imports: [ArticuloInfo],
    providers: [...PROVIDERS, { provide: ReportesApiService, useValue: moderationApi }],
  }).compileComponents();
  const fixture = TestBed.createComponent(ArticuloInfo);
  fixture.componentRef.setInput('articulo', { ...ARTICULO_MOCK, ...articulo });
  fixture.componentRef.setInput('esPropio', esPropio);
  fixture.detectChanges();
  responderValoraciones(ARTICULO_MOCK.vendedor_id, notas);
  await fixture.whenStable();
  return { el: fixture.nativeElement as HTMLElement, fixture };
}

describe('ArticuloDetalle', () => {
  let fixture: ComponentFixture<ArticuloDetalle>;
  let el: HTMLElement;
  let httpMock: HttpTestingController;
  const usuarioId = signal<number | null>(null);
  const authenticated = signal(false);
  const authRole = signal<Rol | null>(null);

  beforeEach(async () => {
    usuarioId.set(null);
    authenticated.set(false);
    authRole.set(null);
    moderationApi.createReport.mockReset();
    moderationApi.createReport.mockResolvedValue(undefined);
    await TestBed.configureTestingModule({
      imports: [ArticuloDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ id: '1' }) },
            paramMap: of(convertToParamMap({ id: '1' })),
          },
        },
        { provide: ReportesApiService, useValue: moderationApi },
        {
          provide: AuthService,
          useValue: { usuarioId, estaAutenticado: () => authenticated(), rol: authRole },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ArticuloDetalle);
    el = fixture.nativeElement;
    fixture.detectChanges();
    const request = httpMock.expectOne(`${API_BASE_URL}/articulos/1`);
    expect(request.request.method).toBe('GET');
    request.flush(ARTICULO_MOCK);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const geocodificacion = httpMock.expectOne(
      (req) =>
        req.url === 'https://nominatim.openstreetmap.org/search' &&
        req.params.get('postalcode') === ARTICULO_MOCK.codigo_postal,
    );
    geocodificacion.flush([{ lat: '40.4168', lon: '-3.7038' }]);
    responderValoraciones(ARTICULO_MOCK.vendedor_id, ['5.00', '4.00', '5.00', '5.00']);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  function responderFavoritos(ids: number[] = []): void {
    httpMock
      .expectOne(`${API_BASE_URL}/articulos/favoritos`)
      .flush(ids.map((id) => ({ ...ARTICULO_MOCK, id })));
    fixture.detectChanges();
  }

  it('carga el artículo de la URL desde la API y conserva los DECIMAL como texto', () => {
    expect(el.querySelector('h1')?.textContent).toContain('Chaqueta denim vintage');
    expect(el.querySelector('.info__precio')?.textContent?.replace(/\s/g, ' ')).toContain('38 €');
  });

  it('traduce los códigos de la BD a texto', () => {
    const etiquetas = el.querySelector('.info__etiquetas')?.textContent ?? '';
    expect(etiquetas).toContain('Como nuevo');
    expect(etiquetas).toContain('Unisex');
    expect(etiquetas).not.toContain('COMO_NUEVO');
  });

  it('muestra la compra y el contacto a visitantes', () => {
    expect(el.textContent).toContain('Comprar ahora');
    expect(el.textContent).toContain('Preguntar al vendedor');
  });

  it('redirige al inicio de sesión al intentar comprar sin estar autenticado', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    el.querySelector<HTMLButtonElement>('.boton--secundario')!.click();

    expect(navegar).toHaveBeenCalledWith(['/login']);
    httpMock.expectNone(`${API_BASE_URL}/articulos/1/comprar`);
  });

  it('permite cancelar la compra sin enviar ninguna petición', () => {
    authenticated.set(true);
    authRole.set('USUARIO');
    usuarioId.set(10);
    fixture.detectChanges();
    responderFavoritos();

    el.querySelector<HTMLButtonElement>('.boton--secundario')!.click();
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')?.textContent).toContain('¿Confirmar compra?');
    el.querySelector<HTMLButtonElement>('.modal-footer .btn-light')!.click();
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeNull();
    httpMock.expectNone(`${API_BASE_URL}/articulos/1/comprar`);
  });

  it('confirma una sola compra y muestra el artículo como vendido', () => {
    authenticated.set(true);
    authRole.set('USUARIO');
    usuarioId.set(10);
    fixture.detectChanges();
    responderFavoritos();

    el.querySelector<HTMLButtonElement>('.boton--secundario')!.click();
    fixture.detectChanges();
    const confirmar = el.querySelector<HTMLButtonElement>('.modal-footer .btn-primary')!;
    confirmar.click();
    confirmar.click();
    fixture.detectChanges();

    const peticion = httpMock.expectOne(`${API_BASE_URL}/articulos/1/comprar`);
    expect(peticion.request.method).toBe('POST');
    httpMock.expectNone(`${API_BASE_URL}/articulos/1/comprar`);
    expect(el.querySelector<HTMLButtonElement>('.boton--secundario')?.disabled).toBe(true);
    peticion.flush({ ...ARTICULO_MOCK, estado: 'VENDIDO' });
    fixture.detectChanges();

    expect(el.querySelector('.compra-ok')?.textContent).toContain('Compra realizada');
    expect(el.querySelector<HTMLButtonElement>('.boton--secundario')?.disabled).toBe(true);
    expect(el.querySelector('.info__aviso')?.textContent).toContain('Vendido');
  });

  it('muestra el error del servidor si el artículo ya no está disponible', () => {
    authenticated.set(true);
    authRole.set('USUARIO');
    usuarioId.set(10);
    fixture.detectChanges();
    responderFavoritos();

    el.querySelector<HTMLButtonElement>('.boton--secundario')!.click();
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('.modal-footer .btn-primary')!.click();
    httpMock.expectOne(`${API_BASE_URL}/articulos/1/comprar`).flush(
      { message: 'Este artículo ya no está disponible.' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(el.querySelector('.compra-error')?.textContent).toContain('ya no está disponible');
    expect(el.querySelector('.compra-ok')).toBeNull();
  });

  it('redirige al inicio de sesión al preguntar sin estar autenticado', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    el.querySelector<HTMLButtonElement>('.boton--primario')!.click();

    expect(navegar).toHaveBeenCalledWith('/login');
  });

  it('ofrece contacto a usuarios, pero no a moderadores ni administradores', () => {
    authenticated.set(true);
    authRole.set('USUARIO');
    usuarioId.set(10);
    fixture.detectChanges();
    responderFavoritos();

    expect(el.querySelector<HTMLButtonElement>('.boton--primario')?.disabled).toBe(false);

    for (const role of ['MODERADOR', 'ADMINISTRADOR'] as const) {
      authRole.set(role);
      fixture.detectChanges();
      expect(el.querySelector('.boton--primario')).toBeNull();
      expect(el.querySelector('.boton--secundario')).toBeNull();
    }
  });

  it.each([200, 201])(
    'abre la conversación existente o nueva devuelta por el servidor (HTTP %i)',
    async (status) => {
      authenticated.set(true);
      authRole.set('USUARIO');
      usuarioId.set(10);
      fixture.detectChanges();
      responderFavoritos();
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const boton = el.querySelector<HTMLButtonElement>('.boton--primario')!;

      boton.click();
      boton.click();
      fixture.detectChanges();

      expect(boton.disabled).toBe(true);
      const peticion = httpMock.expectOne(`${API_BASE_URL}/conversaciones`);
      expect(peticion.request.method).toBe('POST');
      expect(peticion.request.body).toEqual({ articulo_id: ARTICULO_MOCK.id });
      httpMock.expectNone(`${API_BASE_URL}/conversaciones`);
      peticion.flush(
        { message: 'ok', conversacion: { id: 42 } },
        { status, statusText: status === 201 ? 'Created' : 'OK' },
      );
      await vi.waitFor(() => expect(navegar).toHaveBeenCalledWith(['/mensajes', 42]));
    },
  );

  it('muestra el error y permite reintentar si no se puede abrir la conversación', async () => {
    authenticated.set(true);
    authRole.set('USUARIO');
    usuarioId.set(10);
    fixture.detectChanges();
    responderFavoritos();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const boton = el.querySelector<HTMLButtonElement>('.boton--primario')!;

    boton.click();
    httpMock.expectOne(`${API_BASE_URL}/conversaciones`).flush(
      { message: 'Error' },
      { status: 500, statusText: 'Server Error' },
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el.querySelector('.contacto-error')?.textContent).toContain(
      'No se pudo abrir la conversación',
    );
    expect(boton.disabled).toBe(false);
    expect(navegar).not.toHaveBeenCalled();

    boton.click();
    httpMock.expectOne(`${API_BASE_URL}/conversaciones`).flush({
      message: 'ok',
      conversacion: { id: 42 },
    });
    await fixture.whenStable();
    expect(navegar).toHaveBeenCalledWith(['/mensajes', 42]);
  });

  it('muestra las acciones del propietario sin ofrecer contacto ni favoritos', () => {
    usuarioId.set(ARTICULO_MOCK.vendedor_id);
    fixture.detectChanges();

    expect(el.querySelector('[aria-label="Opciones del artículo"]')).not.toBeNull();
    expect(el.querySelector('.galeria__favorito')).toBeNull();
    expect(el.textContent).not.toContain('Preguntar al vendedor');
    expect(el.querySelector('.boton--secundario')).toBeNull();
  });

  it('no muestra la acción de favoritos si no hay sesión iniciada', () => {
    expect(el.querySelector('.galeria__favorito')).toBeNull();
  });

  it('no muestra favoritos a moderadores ni administradores', () => {
    authenticated.set(true);

    for (const role of ['MODERADOR', 'ADMINISTRADOR'] as const) {
      authRole.set(role);
      fixture.detectChanges();

      expect(el.querySelector('.galeria__favorito')).toBeNull();
    }
  });

  it('enlaza las migas con Explora y el perfil con /usuarios/:id', () => {
    const migas = el.querySelectorAll<HTMLAnchorElement>('.migas__link');
    expect(migas[0].getAttribute('href')).toBe('/articulos');
    expect(migas[1].getAttribute('href')).toBe('/articulos?categoria_id=4');
    expect(el.querySelector('.vendedor__perfil')?.getAttribute('href')).toBe('/usuarios/2');
  });

  it('cambia la imagen principal al pulsar una miniatura', async () => {
    const miniaturas = el.querySelectorAll<HTMLButtonElement>('.miniatura');
    miniaturas[2].click();
    await fixture.whenStable();

    expect(el.querySelector('.galeria__contador')?.textContent).toContain('3 / 4');
    expect(miniaturas[2].classList).toContain('miniatura--activa');
  });

  it('calcula la media del vendedor en el front con sus valoraciones', () => {
    expect(el.querySelector('.vendedor__valoracion')?.textContent?.replace(/\s+/g, ' ')).toContain(
      '4,8 · 4 valoraciones',
    );
  });

  it('marca y desmarca el favorito usando el estado persistido del backend', () => {
    authenticated.set(true);
    authRole.set('USUARIO');
    usuarioId.set(10);
    fixture.detectChanges();
    responderFavoritos([ARTICULO_MOCK.id]);

    const button = el.querySelector<HTMLButtonElement>('.galeria__favorito')!;
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.textContent).toContain('♥');

    button.click();
    const request = httpMock.expectOne(`${API_BASE_URL}/articulos/1/favorito`);
    expect(request.request.method).toBe('POST');
    request.flush({ articuloId: 1, isFavorite: false });
    fixture.detectChanges();

    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.textContent).toContain('♡');
  });
});

describe('ArticuloInfo', () => {
  beforeEach(() => {
    moderationApi.createReport.mockClear();
    moderationApi.createReport.mockResolvedValue(undefined);
  });

  it('avisa y desactiva el contacto y el reporte si el artículo no está publicado', async () => {
    const { el } = await crearInfo({ estado: 'EN_REVISION' });

    expect(el.querySelector('.info__aviso')?.textContent).toContain('En revisión');
    expect(el.querySelector<HTMLButtonElement>('.boton--primario')?.disabled).toBe(true);
    expect(el.querySelector<HTMLButtonElement>('.boton--secundario')?.disabled).toBe(true);
    expect(el.querySelector<HTMLButtonElement>('.reportar')?.disabled).toBe(true);
  });

  it('envía el reporte con motivo y detalle solo al enviar el formulario', async () => {
    const { el, fixture } = await crearInfo({});

    el.querySelector<HTMLButtonElement>('.reportar')!.click();
    fixture.detectChanges();
    expect(moderationApi.createReport).not.toHaveBeenCalled();

    const motivo = el.querySelector<HTMLInputElement>('input[type="radio"]')!;
    motivo.click();
    motivo.dispatchEvent(new Event('change', { bubbles: true }));
    const detalle = el.querySelector<HTMLTextAreaElement>('textarea[formControlName="detalle"]')!;
    detalle.value = 'La marca no coincide con la etiqueta.';
    detalle.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    el.querySelector<HTMLFormElement>('.report-dialog form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    await fixture.whenStable();
    expect(moderationApi.createReport).toHaveBeenCalledWith({
      articulo_id: ARTICULO_MOCK.id,
      usuario_reportado_id: null,
      motivo: 'Producto falsificado',
      detalle: 'La marca no coincide con la etiqueta.',
    });
    expect(el.querySelector('.report-success')?.textContent).toContain('reporte del artículo');
  });

  it('reporta al vendedor pasando solo su usuario_reportado_id', async () => {
    const { el, fixture } = await crearInfo({});

    el.querySelector<HTMLButtonElement>('.reportar')!.click();
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('.report-dialog__tabs button:nth-child(2)')!.click();
    fixture.detectChanges();

    const motivo = el.querySelector<HTMLInputElement>('input[type="radio"]')!;
    motivo.click();
    motivo.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    el.querySelector<HTMLFormElement>('.report-dialog form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    await fixture.whenStable();
    expect(moderationApi.createReport).toHaveBeenCalledWith({
      articulo_id: null,
      usuario_reportado_id: ARTICULO_MOCK.vendedor_id,
      motivo: 'Comportamiento inapropiado',
      detalle: null,
    });
    expect(el.querySelector('.report-success')?.textContent).toContain('reporte del usuario');
  });

  it('propietario: badge, aviso de moderación y sin contactar ni reportar', async () => {
    const { el } = await crearInfo({ estado: 'EN_REVISION' }, true);

    expect(el.querySelector('.badge')?.textContent).toContain('En revisión');
    expect(el.querySelector('.alert')?.textContent).toContain('no se puede editar');
    expect(el.textContent).not.toContain('Preguntar al vendedor');
    expect(el.textContent).not.toContain('Reportar artículo');
    expect(el.querySelector('[aria-label="Opciones del artículo"]')).toBeNull();
  });

  it('sin valoraciones no muestra la media del vendedor', async () => {
    const { el } = await crearInfo({});
    expect(el.querySelector('.vendedor__valoracion')).toBeNull();
  });

  it('una sola valoración: en singular', async () => {
    const { el } = await crearInfo({}, false, ['4.00']);
    expect(el.querySelector('.vendedor__valoracion')?.textContent?.replace(/\s+/g, ' ')).toContain(
      '4,0 · 1 valoración',
    );
  });
});
