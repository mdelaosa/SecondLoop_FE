import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../config';
import { Articulo } from '../../models/articulo';
import { EstadoArticulo } from '../../models/enums';
import { ArticuloForm, CAMPO_FOTOS } from './articulo-form';

const ARTICULO: Articulo = {
  id: 7,
  titulo: 'Abrigo de lana',
  descripcion: 'Muy calentito',
  precio: '38.00',
  talla: 'M',
  genero: 'M',
  marca: null,
  estado_conservacion: 'COMO_NUEVO',
  estado: 'BORRADOR',
  publicado_en: '2026-12-01T10:00:00Z',
  vendido_en: null,
  categoria_id: 2,
  categoria_nombre: 'Abrigos',
  vendedor_id: 1,
  vendedor_nombre: 'Lucía',
  vendedor_username: 'lucia',
  vendedor_foto: null,
  localizacion: 'Madrid',
  fotos: [{ id: 1, imagen: 'http://localhost:3000/images/1.jpg' }],
};

describe('ArticuloForm', () => {
  let fixture: ComponentFixture<ArticuloForm>;
  let el: HTMLElement;
  let http: HttpTestingController;

  async function crear(articulo?: Articulo) {
    TestBed.configureTestingModule({
      imports: [ArticuloForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(ArticuloForm);
    if (articulo) {
      fixture.componentRef.setInput('articulo', articulo);
    }
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/categorias`).flush([
      { id: 1, nombre: 'Camisetas' },
      { id: 2, nombre: 'Abrigos' },
    ]);
    await fixture.whenStable();
    el = fixture.nativeElement;
  }

  function escribir(selector: string, valor: string) {
    const control = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
    control.value = valor;
    control.dispatchEvent(new Event('input'));
  }

  function elegir(nombre: string, indice: number) {
    const select = el.querySelector<HTMLSelectElement>(`select[formControlName="${nombre}"]`)!;
    select.selectedIndex = indice;
    select.dispatchEvent(new Event('change'));
  }

  function rellenar() {
    escribir('[formControlName="titulo"]', 'Camiseta');
    escribir('[formControlName="descripcion"]', 'Algodón');
    escribir('[formControlName="precio"]', '12.5');
    elegir('genero', 3); // UNISEX
    elegir('categoria_id', 1); // Camisetas
    elegir('talla', 7); // UNICA
    elegir('estado_conservacion', 1); // NUEVO
  }

  function boton(texto: string): HTMLButtonElement {
    return [...el.querySelectorAll<HTMLButtonElement>('.boton')].find((b) =>
      b.textContent!.includes(texto),
    )!;
  }

  afterEach(() => http.verify());

  it('carga las categorías y usa los códigos de enums en mayúsculas', async () => {
    await crear();
    const opciones = (nombre: string) =>
      [...el.querySelectorAll<HTMLOptionElement>(`select[formControlName="${nombre}"] option`)].map(
        (o) => o.textContent!.trim(),
      );
    expect(opciones('categoria_id')).toEqual(['Seleccionar', 'Camisetas', 'Abrigos']);
    expect(opciones('talla')).toEqual(['Seleccionar', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'Única']);
    expect(opciones('genero')).toEqual(['Seleccionar', 'Hombre', 'Mujer', 'Unisex']);
  });

  it('no envía nada si el formulario no es válido (precio 0)', async () => {
    await crear();
    rellenar();
    escribir('[formControlName="precio"]', '0');
    boton('Guardar borrador').click();
    await fixture.whenStable();

    http.expectNone(`${API_BASE_URL}/articulos`);
    expect(el.textContent).toContain('El precio tiene que ser mayor que 0.');
  });

  it('sin artículo: "Guardar borrador" hace POST multipart con estado BORRADOR', async () => {
    await crear();
    const guardado = vi.fn();
    fixture.componentInstance.guardado.subscribe(guardado);
    rellenar();
    boton('Guardar borrador').click();

    const peticion = http.expectOne(`${API_BASE_URL}/articulos`);
    expect(peticion.request.method).toBe('POST');
    const datos = peticion.request.body as FormData;
    expect(datos).toBeInstanceOf(FormData);
    expect(datos.get('estado')).toBe('BORRADOR');
    expect(datos.get('genero')).toBe('UNISEX');
    expect(datos.get('talla')).toBe('UNICA');
    expect(datos.get('estado_conservacion')).toBe('NUEVO');
    expect(datos.get('categoria_id')).toBe('1');
    expect(datos.get('precio')).toBe('12.5');
    expect(datos.has('marca')).toBe(false);
    expect(CAMPO_FOTOS).toBe('imagenes');
    expect(datos.getAll(CAMPO_FOTOS)).toEqual([]);
    peticion.flush({ ...ARTICULO, id: 9 });

    expect(guardado).toHaveBeenCalledWith(expect.objectContaining({ id: 9 }));
  });

  it('sin fotos no deja publicar', async () => {
    await crear();
    rellenar();
    boton('Publicar').click();
    await fixture.whenStable();

    http.expectNone(`${API_BASE_URL}/articulos`);
    expect(el.textContent).toContain('Añade al menos una foto para publicar.');
  });

  it('con artículo: precarga los datos y "Publicar" hace PUT con estado PUBLICADO', async () => {
    await crear(ARTICULO);
    expect(el.querySelector<HTMLInputElement>('[formControlName="titulo"]')!.value).toBe(
      'Abrigo de lana',
    );
    expect(el.querySelector('h2')!.textContent).toContain('Edita tu prenda');

    boton('Publicar').click();
    const peticion = http.expectOne({ method: 'PUT', url: `${API_BASE_URL}/articulos/7` });
    // El PUT del back no pasa por Multer: tiene que ir en JSON.
    expect(peticion.request.body).toEqual({
      titulo: 'Abrigo de lana',
      descripcion: 'Muy calentito',
      precio: 38,
      categoria_id: 2,
      genero: 'M',
      talla: 'M',
      estado_conservacion: 'COMO_NUEVO',
      marca: null,
      estado: 'PUBLICADO',
    });
    peticion.flush({ ...ARTICULO, estado: 'PUBLICADO' });
    http
      .expectOne({ method: 'GET', url: `${API_BASE_URL}/articulos/7` })
      .flush({ ...ARTICULO, estado: 'PUBLICADO' });
  });

  it('al editar, borra las fotos quitadas y sube las nuevas en su propia ruta', async () => {
    await crear(ARTICULO);
    const guardado = vi.fn();
    fixture.componentInstance.guardado.subscribe(guardado);

    el.querySelector<HTMLButtonElement>('[aria-label="Quitar foto"]')!.click();
    const archivo = new File(['x'], 'nueva.png', { type: 'image/png' });
    const input = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [archivo] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    boton('Guardar borrador').click();
    http.expectOne({ method: 'PUT', url: `${API_BASE_URL}/articulos/7` }).flush(ARTICULO);
    http.expectOne({ method: 'DELETE', url: `${API_BASE_URL}/articulos/7/fotos/1` }).flush({
      fotoId: 1,
    });
    const subida = http.expectOne({ method: 'POST', url: `${API_BASE_URL}/articulos/7/fotos` });
    expect((subida.request.body as FormData).getAll('imagenes')).toHaveLength(1);
    subida.flush([{ id: 2, imagen: 'http://localhost:3000/images/2.png' }]);
    http.expectOne({ method: 'GET', url: `${API_BASE_URL}/articulos/7` }).flush(ARTICULO);

    expect(guardado).toHaveBeenCalled();
  });

  for (const estado of ['EN_REVISION', 'RETIRADO', 'VENDIDO'] as EstadoArticulo[]) {
    it(`${estado}: botones bloqueados y no se envía nada`, async () => {
      await crear({ ...ARTICULO, estado });
      expect(boton('Guardar borrador').disabled).toBe(true);
      expect(boton('Publicar').disabled).toBe(true);
      expect(el.querySelector('[role="alert"]')!.textContent).toContain('no se puede editar');
    });
  }

  it('muestra el message del back si falla', async () => {
    await crear(ARTICULO);
    boton('Guardar borrador').click();
    http
      .expectOne(`${API_BASE_URL}/articulos/7`)
      .flush({ message: 'Estado no válido' }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();
    expect(el.textContent).toContain('Estado no válido');
  });
});
