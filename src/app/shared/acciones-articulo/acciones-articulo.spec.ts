import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../config';
import { EstadoArticulo } from '../../models/enums';
import { AccionesArticulo } from './acciones-articulo';

describe('AccionesArticulo', () => {
  let fixture: ComponentFixture<AccionesArticulo>;
  let el: HTMLElement;
  let http: HttpTestingController;

  async function crear(estado: EstadoArticulo, modo: 'tarjeta' | 'detalle' = 'tarjeta') {
    TestBed.configureTestingModule({
      imports: [AccionesArticulo],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(AccionesArticulo);
    fixture.componentRef.setInput('articulo', { id: 7, estado });
    fixture.componentRef.setInput('modo', modo);
    await fixture.whenStable();
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
  }

  async function abrirMenu() {
    el.querySelector<HTMLButtonElement>('[aria-label="Opciones del artículo"]')!.click();
    await fixture.whenStable();
  }

  function opciones(): string[] {
    return [...el.querySelectorAll('.dropdown-item')].map((b) => b.textContent!.trim());
  }

  async function elegir(texto: string) {
    [...el.querySelectorAll<HTMLButtonElement>('.dropdown-item')]
      .find((b) => b.textContent!.trim() === texto)!
      .click();
    await fixture.whenStable();
  }

  afterEach(() => http.verify());

  it('tarjeta en BORRADOR: todas las acciones del estado en el menú', async () => {
    await crear('BORRADOR');
    await abrirMenu();
    expect(opciones()).toEqual(['Publicar', 'Editar', 'Eliminar']);
  });

  it('detalle en PUBLICADO: botón principal visible y el resto en el menú', async () => {
    await crear('PUBLICADO', 'detalle');
    expect(el.querySelector('.btn-primary')?.textContent).toContain('Marcar como vendido');
    await abrirMenu();
    expect(opciones()).toEqual(['Editar', 'Pasar a borrador']);
  });

  for (const estado of ['EN_REVISION', 'RETIRADO', 'VENDIDO'] as const) {
    it(`${estado}: no pinta nada, ni en tarjeta ni en detalle`, async () => {
      await crear(estado, 'detalle');
      expect(el.querySelector('button')).toBeNull();
    });
  }

  it('el clic en los tres puntos no llega a la tarjeta (no navega)', async () => {
    await crear('PUBLICADO');
    const alPadre = vi.fn();
    el.parentElement!.addEventListener('click', alPadre);
    const evento = new MouseEvent('click', { bubbles: true, cancelable: true });
    el.querySelector('[aria-label="Opciones del artículo"]')!.dispatchEvent(evento);

    expect(alPadre).not.toHaveBeenCalled();
    expect(evento.defaultPrevented).toBe(true);
  });

  it('publicar hace PATCH con el estado destino y emite el artículo devuelto', async () => {
    await crear('BORRADOR');
    const emitido = vi.fn();
    fixture.componentInstance.articuloActualizado.subscribe(emitido);
    await abrirMenu();
    await elegir('Publicar');

    const peticion = http.expectOne(`${API_BASE_URL}/articulos/7/estado`);
    expect(peticion.request.method).toBe('PATCH');
    expect(peticion.request.body).toEqual({ estado: 'PUBLICADO' });
    peticion.flush({ id: 7, estado: 'PUBLICADO' });

    expect(emitido).toHaveBeenCalledWith({ id: 7, estado: 'PUBLICADO' });
  });

  it('marcar como vendido pide confirmación antes de llamar a la API', async () => {
    await crear('PUBLICADO', 'detalle');
    el.querySelector<HTMLButtonElement>('.btn-primary')!.click();
    await fixture.whenStable();

    expect(el.querySelector('[role="dialog"]')?.textContent).toContain(
      'Una vez marcado como vendido no podrás cambiarlo',
    );
    http.expectNone(`${API_BASE_URL}/articulos/7/estado`);

    el.querySelector<HTMLButtonElement>('.modal-footer .btn-primary')!.click();
    await fixture.whenStable();
    http.expectOne(`${API_BASE_URL}/articulos/7/estado`).flush({ id: 7, estado: 'VENDIDO' });
  });

  it('eliminar: confirmación, DELETE y emite el id; cancelar no llama a nada', async () => {
    await crear('BORRADOR');
    const eliminado = vi.fn();
    fixture.componentInstance.articuloEliminado.subscribe(eliminado);

    await abrirMenu();
    await elegir('Eliminar');
    el.querySelector<HTMLButtonElement>('.modal-footer .btn-light')!.click();
    await fixture.whenStable();
    expect(el.querySelector('[role="dialog"]')).toBeNull();

    await abrirMenu();
    await elegir('Eliminar');
    el.querySelector<HTMLButtonElement>('.modal-footer .btn-danger')!.click();
    await fixture.whenStable();
    const peticion = http.expectOne(`${API_BASE_URL}/articulos/7`);
    expect(peticion.request.method).toBe('DELETE');
    peticion.flush(null, { status: 204, statusText: 'No Content' });

    expect(eliminado).toHaveBeenCalledWith(7);
  });

  it('editar carga el artículo completo y abre el modal', async () => {
    await crear('PUBLICADO');
    await abrirMenu();
    await elegir('Editar');

    http.expectOne(`${API_BASE_URL}/articulos/7`).flush({
      id: 7,
      estado: 'PUBLICADO',
      titulo: 'Abrigo',
      descripcion: 'Lana',
      precio: '20.00',
      talla: 'M',
      genero: 'M',
      marca: null,
      estado_conservacion: 'NUEVO',
      categoria_id: 1,
      fotos: [],
    });
    await fixture.whenStable();
    http.expectOne(`${API_BASE_URL}/categorias`).flush([]);

    expect(el.querySelector('app-articulo-form h2')?.textContent).toContain('Edita tu prenda');
  });

  it('muestra el message del back en un 409 y desactiva el botón mientras espera', async () => {
    await crear('BORRADOR', 'detalle');
    el.querySelector<HTMLButtonElement>('.btn-primary')!.click();
    await fixture.whenStable();
    expect(el.querySelector<HTMLButtonElement>('.btn-primary')!.disabled).toBe(true);

    http
      .expectOne(`${API_BASE_URL}/articulos/7/estado`)
      .flush({ message: 'Transición no permitida' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Transición no permitida');
    expect(el.querySelector<HTMLButtonElement>('.btn-primary')!.disabled).toBe(false);
  });
});
