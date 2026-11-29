import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Explore } from './explore';
import type { ApiArticle } from './explore.service';

const article = (
  id: number,
  titulo: string,
  talla: string,
  genero: ApiArticle['genero'],
  categoria_nombre: string,
  precio: number,
  estado_conservacion: ApiArticle['estado_conservacion'],
  marca: string,
): ApiArticle => ({
  id,
  titulo,
  descripcion: '',
  talla,
  genero,
  categoria_nombre,
  precio,
  estado_conservacion,
  marca,
  fotos: [],
});

const apiArticles: ApiArticle[] = [
  {
    ...article(1, 'Blazer de lino crudo', 'M', 'M', 'Trajes y americanas', 38, 'BUEN_ESTADO', 'Massimo Dutti'),
    fotos: [{ id: 1, imagen: 'https://example.com/blazer-lino.jpg' }],
  },
  article(2, 'Abrigo lana camel', 'L', 'H', 'Chaquetas, abrigos y cazadoras', 62, 'COMO_NUEVO', 'COS'),
  article(3, 'Chaqueta negra fluida', 'M', 'M', 'Chaquetas, abrigos y cazadoras', 45, 'BUEN_ESTADO', 'Arket'),
  article(4, 'Traje gris grafito', 'XL', 'H', 'Trajes y americanas', 89, 'NUEVO', 'Suitsupply'),
  article(5, 'Jersey color block', 'S', 'UNISEX', 'Jerséis, punto y sudaderas', 24, 'COMO_NUEVO', 'Thinking MU'),
  article(6, 'Gabardina negra', 'L', 'H', 'Chaquetas, abrigos y cazadoras', 49, 'BUEN_ESTADO', 'Weekday'),
  article(7, 'Vestido midi negro', 'M', 'M', 'Vestidos y monos (mujer)', 42, 'BUEN_ESTADO', 'Alohas'),
  article(8, 'Chaqueta workwear', 'XL', 'H', 'Chaquetas, abrigos y cazadoras', 55, 'BUEN_ESTADO', 'Carhartt WIP'),
];

describe('Explore', () => {
  let component: Explore;
  let fixture: ComponentFixture<Explore>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Explore],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Explore);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const request = httpMock.expectOne('http://localhost:3000/api/articulos');
    expect(request.request.method).toBe('GET');
    request.flush(apiArticles);
    fixture.detectChanges();
  });

  it('should render articles returned by the API', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('.product-card').length).toBe(8);
    expect(fixture.nativeElement.querySelector('.search-icon')?.getAttribute('src')).toBe(
      '/assets/icon-lupa.svg',
    );
    expect(fixture.nativeElement.querySelector('.product-card h2')?.textContent).toContain(
      'Blazer de lino crudo',
    );
    expect(fixture.nativeElement.querySelector('.product-image')?.getAttribute('src')).toBe(
      'https://example.com/blazer-lino.jpg',
    );
    expect(fixture.nativeElement.querySelector('app-navbar')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('app-footer')).toBeFalsy();
  });

  it('should filter products by the search term', () => {
    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'chaqueta';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.product-card').length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Chaqueta negra fluida');
    expect(fixture.nativeElement.textContent).toContain('Chaqueta workwear');
  });

  it('should filter by size and allow clearing filters', () => {
    component.selectedSize.set('S');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.product-card').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Jersey color block');

    component.clearFilters();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.product-card').length).toBe(8);
  });

  it('should provide filter options from the loaded articles', () => {
    component.filtersOpen.set(true);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const sizeCombobox = element.querySelector<HTMLButtonElement>(
      '[role="combobox"][aria-label="Talla"]',
    );
    sizeCombobox?.click();
    fixture.detectChanges();
    const sizeOptions = Array.from(
      element.querySelectorAll<HTMLElement>('#size-options [role="option"]'),
    ).map((option) => option.textContent?.trim());

    const genderCombobox = element.querySelector<HTMLButtonElement>(
      '[role="combobox"][aria-label="Género"]',
    );
    genderCombobox?.click();
    fixture.detectChanges();
    const genderOptions = Array.from(
      element.querySelectorAll<HTMLElement>('#gender-options [role="option"]'),
    ).map((option) => option.textContent?.trim());

    const categoryCombobox = element.querySelector<HTMLButtonElement>(
      '[role="combobox"][aria-label="Categoría"]',
    );
    categoryCombobox?.click();
    fixture.detectChanges();
    const categoryOptions = Array.from(
      element.querySelectorAll<HTMLElement>('#category-options [role="option"]'),
    ).map((option) => option.textContent?.trim());

    expect(sizeOptions).toEqual(['Todas', 'S', 'M', 'L', 'XL']);
    expect(genderOptions).toEqual(['Todas', 'Mujer', 'Hombre', 'Unisex']);
    expect(element.querySelector('#category-options [aria-label="Categorías"]')).toBeTruthy();
    expect(categoryOptions).toHaveLength(5);
    expect(sizeOptions.some((size) => Number.isInteger(Number(size)))).toBe(false);
  });

  it('should filter by category', () => {
    component.filtersOpen.set(true);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const categoryCombobox = element.querySelector<HTMLButtonElement>(
      '[role="combobox"][aria-label="Categoría"]',
    );
    categoryCombobox?.click();
    fixture.detectChanges();

    const suitOption = Array.from(
      element.querySelectorAll<HTMLButtonElement>('#category-options [role="option"]'),
    ).find((option) => option.textContent?.trim() === 'Trajes y americanas');
    expect(suitOption).toBeTruthy();
    suitOption?.click();
    fixture.detectChanges();

    expect(component.selectedCategory()).toBe('Trajes y americanas');
    expect(component.openDropdown()).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.product-card').length).toBe(2);
  });

  it('should toggle a favorite placeholder state', () => {
    const favorite = fixture.nativeElement.querySelector('.favorite-toggle') as HTMLButtonElement;

    expect(favorite.getAttribute('aria-pressed')).toBe('false');
    favorite.click();
    fixture.detectChanges();

    expect(favorite.getAttribute('aria-pressed')).toBe('true');
  });
});
