import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Perfil } from './perfil';

function crear(propio: boolean) {
  TestBed.configureTestingModule({
    imports: [Perfil],
    providers: [
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { data: { propio } },
          paramMap: of(convertToParamMap({ id: '2' })),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(Perfil);
  fixture.detectChanges();
  return { component: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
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

  it('formatea el precio y enlaza cada prenda con su detalle', () => {
    const { el } = crear(false);
    const card = el.querySelector<HTMLAnchorElement>('.card')!;
    expect(card.getAttribute('href')).toBe('/articulo/1');
    expect(card.querySelector('.card__precio')?.textContent?.replace(/\s/g, ' ')).toContain('38 €');
  });
});
