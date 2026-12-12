import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { AdministrationApiService } from '../../../services/administration-api.service';
import { AdministracionCategorias } from './administracion-categorias';

const confirmButton = (element: HTMLElement) =>
  Array.from(element.querySelectorAll<HTMLButtonElement>('.category-action--danger')).find(
    (button) => button.textContent?.includes('Sí, eliminar'),
  );

describe('AdministracionCategorias', () => {
  let fixture: ComponentFixture<AdministracionCategorias>;
  const api = {
    getCategories: vi.fn(),
    getPublishedArticles: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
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
    api.updateCategory.mockReset();
    api.deleteCategory.mockReset();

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
    expect(element.querySelector('[aria-label="Renombrar categoría Ropa"]')).not.toBeNull();
    expect(element.querySelector('[aria-label="Eliminar categoría Ropa"]')).not.toBeNull();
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

  it('renames a category through the backend endpoint', () => {
    api.updateCategory.mockReturnValue(of({ id: 2, nombre: 'Prendas' }));
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector<HTMLButtonElement>('[aria-label="Renombrar categoría Ropa"]')?.click();
    fixture.detectChanges();

    const input = element.querySelector<HTMLInputElement>('#category-edit-2');
    expect(input?.value).toBe('Ropa');
    if (!input) {
      return;
    }

    input.value = 'Prendas';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    element
      .querySelector<HTMLFormElement>('.category-edit-form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(api.updateCategory).toHaveBeenCalledWith(2, 'Prendas');
    expect(element.textContent).toContain('ahora se llama «Prendas»');
    expect(element.querySelector('.category-edit-form')).toBeNull();
  });

  it('asks for confirmation before deleting a category', () => {
    api.deleteCategory.mockReturnValue(of({ id: 4, nombre: 'Calzado' }));
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector<HTMLButtonElement>('[aria-label="Eliminar categoría Calzado"]')?.click();
    fixture.detectChanges();

    expect(api.deleteCategory).not.toHaveBeenCalled();
    expect(element.textContent).toContain('¿Eliminar «Calzado»?');

    confirmButton(element)?.click();
    fixture.detectChanges();

    expect(api.deleteCategory).toHaveBeenCalledWith(4);
    expect(element.querySelectorAll('.category-card')).toHaveLength(1);
    expect(element.textContent).toContain('Se eliminó la categoría «Calzado».');
  });

  it('shows the backend message when a category with articles cannot be deleted', () => {
    api.deleteCategory.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              message: 'No se puede eliminar la categoría porque tiene artículos asociados.',
            },
          }),
      ),
    );
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector<HTMLButtonElement>('[aria-label="Eliminar categoría Ropa"]')?.click();
    fixture.detectChanges();
    confirmButton(element)?.click();
    fixture.detectChanges();

    expect(element.querySelectorAll('.category-card')).toHaveLength(2);
    expect(element.textContent).toContain('tiene artículos asociados');
  });

  it('clears a delete error when opening the form to create a category', () => {
    api.deleteCategory.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              message: 'No se puede eliminar la categoría porque tiene artículos asociados.',
            },
          }),
      ),
    );
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector<HTMLButtonElement>('[aria-label="Eliminar categoría Ropa"]')?.click();
    fixture.detectChanges();
    confirmButton(element)?.click();
    fixture.detectChanges();

    expect(element.textContent).toContain('tiene artículos asociados');

    element.querySelector<HTMLButtonElement>('.new-category-button')?.click();
    fixture.detectChanges();

    expect(element.textContent).not.toContain('tiene artículos asociados');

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

    expect(element.textContent).toContain('Se creó la categoría «Vintage».');
    expect(element.textContent).not.toContain('tiene artículos asociados');
  });
});
