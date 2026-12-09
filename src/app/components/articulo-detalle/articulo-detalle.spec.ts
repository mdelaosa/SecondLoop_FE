import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../config';
import { Valoracion } from '../../models/valoracion';
import { ArticuloDetalle } from './articulo-detalle';
import { ArticuloInfo } from './info/articulo-info';
import { ARTICULO_MOCK } from './articulo-mock';

const PROVIDERS = [provideRouter([]), provideHttpClient(), provideHttpClientTesting()];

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
  await TestBed.configureTestingModule({ imports: [ArticuloInfo], providers: PROVIDERS }).compileComponents();
  const fixture = TestBed.createComponent(ArticuloInfo);
  fixture.componentRef.setInput('articulo', { ...ARTICULO_MOCK, ...articulo });
  fixture.componentRef.setInput('esPropio', esPropio);
  fixture.detectChanges();
  responderValoraciones(ARTICULO_MOCK.vendedor_id, notas);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('ArticuloDetalle', () => {
  let fixture: ComponentFixture<ArticuloDetalle>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArticuloDetalle],
      providers: PROVIDERS,
    }).compileComponents();

    fixture = TestBed.createComponent(ArticuloDetalle);
    el = fixture.nativeElement;
    fixture.detectChanges();
    responderValoraciones(ARTICULO_MOCK.vendedor_id, ['5.00', '4.00', '5.00', '5.00']);
    await fixture.whenStable();
  });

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

  it('calcula la media del vendedor en el front con sus valoraciones', () => {
    expect(el.querySelector('.vendedor__valoracion')?.textContent?.replace(/\s+/g, ' ')).toContain(
      '4,8 · 4 valoraciones',
    );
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
    const el = await crearInfo({ estado: 'VENDIDO' });

    expect(el.querySelector('.info__aviso')?.textContent).toContain('Vendido');
    expect(el.querySelector<HTMLButtonElement>('.boton--primario')?.disabled).toBe(true);
  });

  it('propietario: badge, aviso de moderación y sin contactar ni reportar', async () => {
    const el = await crearInfo({ estado: 'EN_REVISION' }, true);

    expect(el.querySelector('.badge')?.textContent).toContain('En revisión');
    expect(el.querySelector('.alert')?.textContent).toContain('no se puede editar');
    expect(el.textContent).not.toContain('Preguntar al vendedor');
    expect(el.textContent).not.toContain('Reportar artículo');
    expect(el.querySelector('[aria-label="Opciones del artículo"]')).toBeNull();
  });

  it('sin valoraciones no muestra la media del vendedor', async () => {
    const el = await crearInfo({});
    expect(el.querySelector('.vendedor__valoracion')).toBeNull();
  });

  it('una sola valoración: en singular', async () => {
    const el = await crearInfo({}, false, ['4.00']);
    expect(el.querySelector('.vendedor__valoracion')?.textContent?.replace(/\s+/g, ' ')).toContain(
      '4,0 · 1 valoración',
    );
  });
});
