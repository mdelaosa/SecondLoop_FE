import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { API_BASE_URL } from '../../config';
import { ArticuloDetalle } from './articulo-detalle';
import { ArticuloInfo } from './info/articulo-info';
import { ARTICULO_MOCK } from './articulo-mock';

describe('ArticuloDetalle', () => {
  let fixture: ComponentFixture<ArticuloDetalle>;
  let el: HTMLElement;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArticuloDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: '1' })) },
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
    const geocodificacion = httpMock.expectOne(
      (req) =>
        req.url === 'https://nominatim.openstreetmap.org/search' &&
        req.params.get('postalcode') === ARTICULO_MOCK.codigo_postal,
    );
    geocodificacion.flush([{ lat: '40.4168', lon: '-3.7038' }]);
    await fixture.whenStable();
  });

  afterEach(() => httpMock.verify());

  it('muestra el título y el precio aunque el back mande el DECIMAL como texto', () => {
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
  it('avisa y desactiva el contacto si el artículo está vendido', async () => {
    await TestBed.configureTestingModule({
      imports: [ArticuloInfo],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ArticuloInfo);
    fixture.componentRef.setInput('articulo', { ...ARTICULO_MOCK, estado: 'VENDIDO' });
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.info__aviso')?.textContent).toContain('Vendido');
    expect(el.querySelector<HTMLButtonElement>('.boton--primario')?.disabled).toBe(true);
  });
});
