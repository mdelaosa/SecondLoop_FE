import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AdministrationApiService } from '../../../services/administration-api.service';
import { AdministracionCategorias } from './administracion-categorias';

describe('AdministracionCategorias', () => {
  let fixture: ComponentFixture<AdministracionCategorias>;
  const api = {
    getCategories: vi.fn(),
    getPublishedArticles: vi.fn(),
    createCategory: vi.fn(),
  };

  beforeEach(async () => {
    api.getCategories.mockReturnValue(
      of([
        { id: 2, nombre: 'Ropa' },
        { id: 4, nombre: 'Calzado' },
      ]),
    );
    api.getPublishedArticles.mockReturnValue(
      of([{ categoria_id: 2 }, { categoria_id: 2 }, { categoria_id: 4 }]),
    );
    api.createCategory.mockReturnValue(of({ id: 10, nombre: 'Vintage' }));

    await TestBed.configureTestingModule({
      imports: [AdministracionCategorias],
      providers: [{ provide: AdministrationApiService, useValue: api }],
    }).compileComponents();

    fixture = TestBed.createComponent(AdministracionCategorias);
    fixture.detectChanges();
  });

  it('renders categories and published article counts returned by the backend APIs', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelectorAll('.category-card')).toHaveLength(2);
    expect(element.querySelector('.new-category-button')?.textContent).toContain('Nueva categoría');
    expect(element.textContent).toContain('Ropa');
    expect(element.textContent).toContain('2 artículos publicados');
    expect(element.textContent).toContain('1 artículo publicado');
    expect(element.querySelectorAll('.category-card button:disabled')).toHaveLength(2);
    expect(element.textContent).toContain('Deshabilitar categorías necesita soporte del backend');
  });

  it('creates a category using the existing backend endpoint', () => {
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.new-category-button')?.click();
    fixture.detectChanges();

    const input = element.querySelector<HTMLInputElement>('#category-name');
    expect(input).not.toBeNull();
    if (!input) {
      return;
    }

    input.value = 'Vintage';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    element
      .querySelector<HTMLFormElement>('#category-create-form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(api.createCategory).toHaveBeenCalledWith('Vintage');
    expect(element.textContent).toContain('Se creó la categoría «Vintage».');
    expect(element.textContent).toContain('Vintage');
  });
});
