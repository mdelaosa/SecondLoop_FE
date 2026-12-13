import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../config';
import { vi } from 'vitest';
import { ReportesApiService } from '../../services/reportes-api.service';
import { Perfil } from './perfil';
import { ArticuloPerfil, UsuarioPropio, UsuarioPublico, Valoracion } from './perfil.models';

const usuarioPublico: UsuarioPublico = {
  id: 2,
  username: 'mario.r',
  foto: null,
  localizacion: 'Sevilla',
  creado_en: '2024-05-02T10:00:00Z',
};

const usuarioPropio: UsuarioPropio = {
  id: 1,
  username: 'clara.m',
  foto: null,
  localizacion: 'Madrid',
  creado_en: '2023-03-14T10:00:00Z',
  nombre: 'Clara',
  apellidos: 'Martín López',
  email: 'clara@example.com',
};

/** Forma de GET /articulos/propios: todos los estados, con fotos. */
function articulos(): ArticuloPerfil[] {
  const base = {
    fotos: [{ id: 1, imagen: 'http://localhost:3000/images/blazer-lino.jpg' }],
    genero: 'M' as const,
    estado_conservacion: 'COMO_NUEVO' as const,
    categoria_nombre: 'Chaquetas',
  };
  return [
    { ...base, id: 1, titulo: 'Blazer de lino crudo', precio: '38.00', talla: 'M', marca: 'Massimo Dutti', estado: 'PUBLICADO' },
    { ...base, id: 2, titulo: 'Camisa de algodón', precio: '18.00', talla: 'S', marca: 'COS', estado: 'VENDIDO' },
    { ...base, id: 3, titulo: 'Pantalón sastre', precio: '25.50', talla: 'M', marca: null, estado: 'EN_REVISION' },
    { ...base, id: 4, titulo: 'Chaqueta ligera', precio: '30.00', talla: 'L', genero: 'UNISEX', marca: 'Zara', estado: 'BORRADOR' },
    { ...base, id: 5, titulo: 'Vestido midi', precio: '22.00', talla: 'UNICA', marca: null, estado: 'RETIRADO', fotos: [] },
  ];
}

/** Forma de GET /usuarios/:id/articulos: el back ya filtra a PUBLICADO. */
function articulosDeUsuario(): ArticuloPerfil[] {
  return articulos().filter((a) => a.estado === 'PUBLICADO');
}

/** Responde a las peticiones de perfil y artículos según el tipo de perfil. */
function responderPerfil(propio: boolean, compras: 'con-articulos' | 'vacio' | 'error' = 'con-articulos') {
  const http = TestBed.inject(HttpTestingController);
  if (propio) {
    http.expectOne(`${API_BASE_URL}/usuarios/perfil`).flush({ message: 'ok', usuario: usuarioPropio });
    http.expectOne(`${API_BASE_URL}/articulos/propios`).flush(articulos());
    http
      .expectOne(`${API_BASE_URL}/articulos/favoritos`)
      .flush(articulos().filter((articulo) => articulo.estado === 'PUBLICADO'));
    const comprados = http.expectOne(`${API_BASE_URL}/articulos/comprados`);
    if (compras === 'error') {
      comprados.flush({ message: 'Error' }, { status: 500, statusText: 'Server Error' });
    } else {
      comprados.flush(compras === 'vacio' ? [] : [articulos()[1]]);
    }
  } else {
    http.expectOne(`${API_BASE_URL}/usuarios/2`).flush({ message: 'ok', usuario: usuarioPublico });
    http
      .expectOne(`${API_BASE_URL}/usuarios/2/articulos`)
      .flush({ message: 'ok', articulos: articulosDeUsuario() });
  }
}

/** Forma real del back: puntuacion DECIMAL como texto y sin ordenar. */
function valoraciones(receptor_id: number): Valoracion[] {
  const v = (id: number, puntuacion: string, creado_en: string, emisor_id: number | null) => ({
    id, puntuacion, comentario: null, creado_en, receptor_id, emisor_id,
    emisor_username: emisor_id === null ? null : `usuario${emisor_id}`,
    emisor_foto: null,
  });
  return [
    v(1, '4.00', '2026-09-18T09:00:00Z', 5),
    v(2, '5.00', '2026-11-16T09:00:00Z', 3),
    v(3, '5.00', '2026-08-20T09:00:00Z', null),
    v(4, '5.00', '2026-10-30T09:00:00Z', 4),
  ];
}

const moderationApi = {
  createReport: vi.fn().mockResolvedValue(undefined),
};

function crear(propio: boolean, compras: 'con-articulos' | 'vacio' | 'error' = 'con-articulos') {
  TestBed.configureTestingModule({
    imports: [Perfil],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { data: { propio } },
          paramMap: of(convertToParamMap({ id: '2' })),
        },
      },
      { provide: ReportesApiService, useValue: moderationApi },
    ],
  });
  const fixture = TestBed.createComponent(Perfil);
  fixture.detectChanges();
  responderPerfil(propio, compras);
  const id = propio ? 1 : 2;
  TestBed.inject(HttpTestingController)
    .expectOne(`${API_BASE_URL}/valoraciones/usuarios/${id}`)
    .flush({ message: 'ok', valoraciones: valoraciones(id) });
  fixture.detectChanges();
  return {
    component: fixture.componentInstance,
    el: fixture.nativeElement as HTMLElement,
    fixture,
  };
}

describe('Perfil', () => {
  it('perfil propio: muestra todos los artículos con su estado, email y Editar perfil', () => {
    const { component, el } = crear(true);
    expect(component.esPropio).toBe(true);
    expect(el.querySelectorAll('.card').length).toBe(5);
    expect(el.querySelectorAll('.badge').length).toBe(5);
    expect(el.textContent).toContain('Editar perfil');
    expect(el.textContent).toContain('@example.com');
    expect(el.textContent).not.toContain('Reportar usuario');
  });

  it('muestra la pestaña Favoritos y quita el artículo al desmarcarlo', async () => {
    const { component, el, fixture } = crear(true);
    const tabs = Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const favoritesTab = tabs.find((tab) => tab.textContent?.includes('Favoritos'))!;

    expect(favoritesTab.textContent).toContain('Favoritos (1)');
    favoritesTab.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.tarjeta__favorito')).toHaveLength(1);
    expect(el.textContent).toContain('Blazer de lino crudo');

    el.querySelector<HTMLButtonElement>('.tarjeta__favorito')!.click();
    const request = TestBed.inject(HttpTestingController).expectOne(
      `${API_BASE_URL}/articulos/1/favorito`,
    );
    expect(request.request.method).toBe('POST');
    request.flush({ articuloId: 1, isFavorite: false });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.favoritos()).toHaveLength(0);
    expect(el.querySelectorAll('.tarjeta__favorito')).toHaveLength(0);
    expect(el.textContent).toContain('Favoritos (0)');
    expect(el.textContent).toContain('Todavía no tienes artículos guardados en favoritos');
  });

  it('muestra solo las compras del perfil propio y enlaza su detalle', () => {
    const { el, fixture } = crear(true);
    const tab = Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
      .find((button) => button.textContent?.includes('Comprados'))!;

    expect(tab.textContent?.replace(/\s+/g, ' ')).toContain('Comprados (1)');
    tab.click();
    fixture.detectChanges();

    expect(el.querySelector('.titulo')?.textContent).toContain('Tus compras');
    expect(el.querySelectorAll('.card')).toHaveLength(1);
    expect(el.querySelector('.card')?.textContent).toContain('Camisa de algodón');
    expect(el.querySelector('.card')?.getAttribute('href')).toBe('/articulo/2');
    expect(el.querySelector('.tarjeta__favorito')).toBeNull();
  });

  it('muestra un mensaje cuando no hay compras', () => {
    const { el, fixture } = crear(true, 'vacio');
    Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
      .find((button) => button.textContent?.includes('Comprados'))!.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Todavía no has comprado ningún artículo.');
  });

  it('informa del error de compras sin mostrar un listado vacío como si fuera correcto', () => {
    const { el, fixture } = crear(true, 'error');
    const tab = Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
      .find((button) => button.textContent?.includes('Comprados'))!;
    expect(tab.textContent).not.toContain('(0)');
    tab.click();
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No se pudieron cargar tus compras');
    expect(el.textContent).not.toContain('Todavía no has comprado ningún artículo.');
  });

  it('Editar perfil: abre el modal relleno, guarda con PUT y actualiza la cabecera', async () => {
    const { el, fixture } = crear(true);
    el.querySelector<HTMLButtonElement>('.hero .btn-outline')!.click();
    fixture.detectChanges();

    const modal = el.querySelector('app-editar-perfil')!;
    expect(modal.textContent).toContain('Edita tu perfil');
    const username = modal.querySelector<HTMLInputElement>('#editar-username')!;
    expect(username.value).toBe('clara.m');
    expect(modal.querySelector<HTMLInputElement>('#editar-email')!.value).toBe('clara@example.com');

    username.value = 'clara.nueva';
    username.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    modal.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();

    const peticion = TestBed.inject(HttpTestingController).expectOne(`${API_BASE_URL}/usuarios/perfil`);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({
      nombre: 'Clara',
      apellidos: 'Martín López',
      username: 'clara.nueva',
      email: 'clara@example.com',
      foto: null,
    });
    peticion.flush({ message: 'ok', usuario: { ...usuarioPropio, username: 'clara.nueva' } });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el.querySelector('app-editar-perfil')).toBeNull();
    expect(el.querySelector('.hero__nombre')?.textContent).toContain('clara.nueva');
  });

  it('perfil público: solo publicados, sin email y con Reportar usuario', () => {
    const { component, el } = crear(false);
    expect(component.esPropio).toBe(false);
    expect(component.articulos().map((a) => a.id)).toEqual([1]);
    expect(el.querySelector<HTMLImageElement>('.card__foto img')?.src).toContain('blazer-lino.jpg');
    expect(el.querySelectorAll('.badge').length).toBe(0);
    expect(el.textContent).not.toContain('@');
    expect(el.textContent).not.toContain('Editar perfil');
    expect(el.textContent).toContain('Reportar usuario');
    expect(el.querySelector('.hero__nombre')?.textContent).toContain('mario.r');
    expect(el.textContent).toContain('Sevilla');
    expect(el.textContent).toContain('En SecondLoop desde 2024');
    expect(el.textContent).not.toContain('Comprados');
    TestBed.inject(HttpTestingController).expectNone(`${API_BASE_URL}/articulos/comprados`);
  });

  it('perfil propio: menú de tres puntos solo en BORRADOR y PUBLICADO; en el público, ninguno', () => {
    const propio = crear(true).el;
    expect(propio.querySelectorAll('[aria-label="Opciones del artículo"]').length).toBe(2);
    expect(propio.textContent).toContain('Retirado por moderación');
    TestBed.resetTestingModule();
    expect(crear(false).el.querySelector('[aria-label="Opciones del artículo"]')).toBeNull();
  });

  it('calcula la media con las puntuaciones que el back manda como texto', () => {
    const { component, el } = crear(false);
    expect(component.numValoraciones()).toBe(4);
    expect(component.media()).toBeCloseTo(4.75);
    expect(el.querySelector('.stat__valor')?.textContent).toContain('4,8');
  });

  it('ordena las valoraciones de la más reciente a la más antigua', () => {
    const { component } = crear(false);
    expect(component.valoraciones().map((v) => v.id)).toEqual([2, 4, 1, 3]);
  });

  it('sin valoraciones no hay media (evita NaN)', () => {
    TestBed.configureTestingModule({
      imports: [Perfil],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { propio: false } }, paramMap: of(convertToParamMap({ id: '2' })) },
        },
        { provide: ReportesApiService, useValue: moderationApi },
      ],
    });
    const fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();
    responderPerfil(false);
    TestBed.inject(HttpTestingController)
      .expectOne(`${API_BASE_URL}/valoraciones/usuarios/2`)
      .flush({ message: 'ok', valoraciones: [] });
    fixture.detectChanges();
    expect(fixture.componentInstance.media()).toBeNull();
    expect(fixture.nativeElement.querySelector('.stat__valor')?.textContent).toContain('–');
  });

  it('formatea el precio y enlaza cada prenda con su detalle', () => {
    const { el } = crear(false);
    const card = el.querySelector<HTMLAnchorElement>('.card')!;
    expect(card.getAttribute('href')).toBe('/articulo/1');
    expect(card.querySelector('.card__precio')?.textContent?.replace(/\s/g, ' ')).toContain('38 €');
  });

  it('abre el reporte de usuario desde el perfil y envía solo el ID del usuario', async () => {
    moderationApi.createReport.mockClear();
    const { el, fixture } = crear(false);

    el.querySelector<HTMLButtonElement>('.btn-outline')!.click();
    fixture.detectChanges();
    el.querySelector<HTMLInputElement>('input[type="radio"]')!.click();
    el.querySelector<HTMLFormElement>('.report-dialog form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();

    expect(moderationApi.createReport).toHaveBeenCalledWith({
      articulo_id: null,
      usuario_reportado_id: 2,
      motivo: 'Comportamiento inapropiado',
      detalle: null,
    });
    expect(el.querySelector('.report-success')?.textContent).toContain('reporte del usuario');
  });
});

describe('Perfil: errores del back', () => {
  function crearSinResponder(propio: boolean) {
    TestBed.configureTestingModule({
      imports: [Perfil],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { propio } }, paramMap: of(convertToParamMap({ id: '2' })) },
        },
        { provide: ReportesApiService, useValue: moderationApi },
      ],
    });
    const fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();
    return { fixture, http: TestBed.inject(HttpTestingController) };
  }

  it('muestra "Cargando" mientras llega el perfil y un error si falla', () => {
    const { fixture, http } = crearSinResponder(true);
    expect(fixture.nativeElement.textContent).toContain('Cargando perfil');
    http
      .expectOne(`${API_BASE_URL}/usuarios/perfil`)
      .flush({ message: 'Token inválido' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se ha podido cargar tu perfil');
  });

  it('perfil público de un usuario que no existe (404)', () => {
    const { fixture, http } = crearSinResponder(false);
    http
      .expectOne(`${API_BASE_URL}/usuarios/2`)
      .flush({ message: 'Usuario no encontrado' }, { status: 404, statusText: 'Not Found' });
    http.expectNone(`${API_BASE_URL}/usuarios/2/articulos`);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Este usuario no existe');
  });
});
