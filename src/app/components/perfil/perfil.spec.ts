import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../config';
import { vi } from 'vitest';
import { ReportesApiService } from '../../services/reportes-api.service';
import { Perfil } from './perfil';
import { Valoracion } from './perfil.models';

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

function crear(propio: boolean) {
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

  it('perfil público: solo publicados, sin email y con Reportar usuario', () => {
    const { component, el } = crear(false);
    expect(component.esPropio).toBe(false);
    expect(component.articulos().every((a) => a.estado === 'PUBLICADO')).toBe(true);
    expect(el.querySelectorAll('.badge').length).toBe(0);
    expect(el.textContent).not.toContain('@');
    expect(el.textContent).not.toContain('Editar perfil');
    expect(el.textContent).toContain('Reportar usuario');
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
