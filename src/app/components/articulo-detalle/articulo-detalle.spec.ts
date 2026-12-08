import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ArticulosApiService } from '../../services/articulos-api.service';
import { ReportesApiService } from '../../services/reportes-api.service';
import { ArticuloDetalle } from './articulo-detalle';
import { ArticuloInfo } from './info/articulo-info';
import { ARTICULO_MOCK } from './articulo-mock';

describe('ArticuloDetalle', () => {
  let fixture: ComponentFixture<ArticuloDetalle>;
  let el: HTMLElement;
  let httpMock: HttpTestingController;
  const articulosApi = {
    obtenerPorId: vi.fn().mockReturnValue(of(ARTICULO_MOCK)),
  };
  const moderationApi = {
    createReport: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    articulosApi.obtenerPorId.mockReturnValue(of(ARTICULO_MOCK));
    moderationApi.createReport.mockResolvedValue(undefined);
    await TestBed.configureTestingModule({
      imports: [ArticuloDetalle],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ id: '1' }) },
            paramMap: of(convertToParamMap({ id: '1' })),
          },
        },
        { provide: ArticulosApiService, useValue: articulosApi },
        { provide: ReportesApiService, useValue: moderationApi },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ArticuloDetalle);
    el = fixture.nativeElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const geocodificacion = httpMock.expectOne(
      (req) =>
        req.url === 'https://nominatim.openstreetmap.org/search' &&
        req.params.get('postalcode') === ARTICULO_MOCK.codigo_postal,
    );
    geocodificacion.flush([{ lat: '40.4168', lon: '-3.7038' }]);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  it('carga el artículo de la URL desde la API y conserva los DECIMAL como texto', () => {
    expect(articulosApi.obtenerPorId).toHaveBeenCalledWith(1);
    expect(el.querySelector('h1')?.textContent).toContain('Chaqueta denim vintage');
    expect(el.querySelector('.info__precio')?.textContent?.replace(/\s/g, ' ')).toContain('38 €');
  });

  it('traduce los códigos de la BD a texto', () => {
    const etiquetas = el.querySelector('.info__etiquetas')?.textContent ?? '';
    expect(etiquetas).toContain('Como nuevo');
    expect(etiquetas).toContain('Unisex');
    expect(etiquetas).not.toContain('COMO_NUEVO');
  });

  it('no ofrece comprar (el enunciado no tiene compra)', () => {
    expect(el.textContent).not.toContain('Comprar');
    expect(el.textContent).toContain('Preguntar al vendedor');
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

  it('alterna el estado de favorito', async () => {
    const boton = el.querySelector<HTMLButtonElement>('.galeria__favorito')!;
    boton.click();
    await fixture.whenStable();

    expect(boton.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('ArticuloInfo', () => {
  const moderationApi = {
    createReport: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    moderationApi.createReport.mockClear();
    moderationApi.createReport.mockResolvedValue(undefined);
  });

  it('avisa y desactiva el contacto y el reporte si el artículo no está publicado', async () => {
    await TestBed.configureTestingModule({
      imports: [ArticuloInfo],
      providers: [
        provideRouter([]),
        { provide: ReportesApiService, useValue: moderationApi },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ArticuloInfo);
    fixture.componentRef.setInput('articulo', { ...ARTICULO_MOCK, estado: 'EN_REVISION' });
    fixture.detectChanges();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.info__aviso')?.textContent).toContain('En revisión');
    expect(el.querySelector<HTMLButtonElement>('.boton--primario')?.disabled).toBe(true);
    expect(el.querySelector<HTMLButtonElement>('.reportar')?.disabled).toBe(true);
  });

  it('envía el reporte con motivo y detalle solo al enviar el formulario', async () => {
    await TestBed.configureTestingModule({
      imports: [ArticuloInfo],
      providers: [
        provideRouter([]),
        { provide: ReportesApiService, useValue: moderationApi },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ArticuloInfo);
    fixture.componentRef.setInput('articulo', ARTICULO_MOCK);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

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
    await TestBed.configureTestingModule({
      imports: [ArticuloInfo],
      providers: [
        provideRouter([]),
        { provide: ReportesApiService, useValue: moderationApi },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ArticuloInfo);
    fixture.componentRef.setInput('articulo', ARTICULO_MOCK);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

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
});
