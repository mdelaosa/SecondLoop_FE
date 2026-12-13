import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_BASE_URL } from '../../config';
import type { ArticuloResumen } from '../../models/articulo';
import type { EstadoConservacion, Genero, Talla } from '../../models/enums';
import type { Rol } from '../../models/rol';
import { AuthService } from '../../services/auth.service';
import { Explore } from './explore';

const article = (
  id: number,
  titulo: string,
  talla: Talla,
  genero: Genero,
  categoria_nombre: string,
  precio: number,
  estado_conservacion: EstadoConservacion,
  marca: string,
  localizacion = 'Madrid',
): ArticuloResumen => ({
  id,
  categoria_id: categoria_nombre === 'Trajes y americanas' ? 1 : 2,
  titulo,
  descripcion: '',
  talla,
  genero,
  estado: 'PUBLICADO',
  publicado_en: '2026-01-01T00:00:00.000Z',
  vendido_en: null,
  categoria_nombre,
  precio,
  estado_conservacion,
  marca,
  vendedor_id: 1,
  vendedor_username: 'vendedor',
  localizacion,
  codigo_postal: '28001',
  fotos: [],
});

// Datos de prueba: no llaman a la API, para pruebas automatizadas. Se usan en el test de Explore para simular la respuesta de la API.
const apiArticles: ArticuloResumen[] = [
  {
    ...article(1, 'Blazer de lino crudo', 'M', 'M', 'Trajes y americanas', 38, 'BUEN_ESTADO', 'Massimo Dutti'),
    fotos: [{ id: 1, imagen: 'https://example.com/blazer-lino.jpg' }],
  },
  article(
    2,
    'Abrigo lana camel',
    'L',
    'H',
    'Chaquetas, abrigos y cazadoras',
    62,
    'COMO_NUEVO',
    'COS',
    'Madrid',
  ),
  article(3, 'Chaqueta negra fluida', 'M', 'M', 'Chaquetas, abrigos y cazadoras', 45, 'BUEN_ESTADO', 'Arket'),
  article(4, 'Traje gris grafito', 'XL', 'H', 'Trajes y americanas', 89, 'NUEVO', 'Suitsupply', 'Barcelona'),
  article(5, 'Jersey color block', 'S', 'UNISEX', 'Jerséis, punto y sudaderas', 16.5, 'COMO_NUEVO', 'Thinking MU', 'Valencia'),
  article(6, 'Gabardina negra', 'L', 'H', 'Chaquetas, abrigos y cazadoras', 49, 'BUEN_ESTADO', 'Weekday'),
  article(7, 'Vestido midi negro', 'M', 'M', 'Vestidos y monos (mujer)', 42, 'BUEN_ESTADO', 'Alohas'),
  article(8, 'Chaqueta workwear', 'XL', 'H', 'Chaquetas, abrigos y cazadoras', 20.5, 'BUEN_ESTADO', 'Carhartt WIP', 'Barcelona'),
];

describe('Explore', () => {
  const authenticated = signal(false);
  const authRole = signal<Rol | null>(null);
  const currentUserId = signal<number | null>(null);
  let component: Explore;
  let fixture: ComponentFixture<Explore>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    authenticated.set(false);
    authRole.set(null);
    currentUserId.set(null);
    await TestBed.configureTestingModule({
      imports: [Explore],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            estaAutenticado: () => authenticated(),
            rol: authRole,
            usuarioId: currentUserId,
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Explore);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const request = httpMock.expectOne(`${API_BASE_URL}/articulos`);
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
    expect(
      fixture.nativeElement.querySelector('.product-image-link')?.getAttribute('href'),
    ).toBe('/articulo/1');
    expect(
      fixture.nativeElement.querySelector('.product-details-link')?.getAttribute('href'),
    ).toBe('/articulo/1');
    expect(fixture.nativeElement.querySelector('app-navbar')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('app-footer')).toBeFalsy();
  });

  it('should show at most 12 articles per page', () => {
    const additionalProducts = component.products()
      .slice(0, 5)
      .map((product, index) => ({ ...product, id: 100 + index }));
    component.products.update((products) => [...products, ...additionalProducts]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.product-card')).toHaveLength(12);
    expect(fixture.nativeElement.querySelector('.pagination')?.textContent).toContain(
      'Página 1 de 2',
    );

    (
      fixture.nativeElement.querySelector(
        '.pagination__button:last-child',
      ) as HTMLButtonElement | null
    )?.click();
    fixture.detectChanges();

    expect(component.currentPage()).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('.product-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.pagination')?.textContent).toContain(
      'Página 2 de 2',
    );
  });

  it('should filter products by the search term', () => {
    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'chaqueta';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.product-card').length).toBe(4);
    expect(fixture.nativeElement.textContent).toContain('Abrigo lana camel');
    expect(fixture.nativeElement.textContent).toContain('Chaqueta negra fluida');
    expect(fixture.nativeElement.textContent).toContain('Chaqueta workwear');
    expect(fixture.nativeElement.textContent).toContain('Gabardina negra');
  });

  it('should filter by size and allow clearing filters', () => {
    component.selectedSize.set('S');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.product-card').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Jersey color block');

    component.selectedMaxPrice.set(40);
    component.selectedLocation.set('Barcelona');
    component.clearFilters();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.product-card').length).toBe(8);
    expect(component.selectedMaxPrice()).toBeNull();
    expect(component.selectedLocation()).toBe('');
  });

  it('applies search and filters locally without requesting filtered results', () => {
    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'lino';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    component.selectedSize.set('M');
    component.selectedGender.set('Mujer');
    component.selectedCategory.set('Trajes y americanas');
    component.selectedCondition.set('Buen estado');
    component.selectedLocation.set('Madrid');
    component.selectedMaxPrice.set(40);

    component.applyFilters();
    httpMock.expectNone(`${API_BASE_URL}/articulos`);

    expect(component.filteredProducts().map((product) => product.name)).toEqual([
      'Blazer de lino crudo',
    ]);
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
    expect(element.querySelector('#category-options .filter-group-label')).toBeNull();
    expect(element.querySelector('.category-filter > span')?.textContent?.trim()).toBe(
      'Categoría',
    );
    expect(categoryOptions).toHaveLength(5);
    expect(sizeOptions.some((size) => Number.isInteger(Number(size)))).toBe(false);
  });

  it('should filter by the price slider and combine it with location', () => {
    component.filtersOpen.set(true);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const minSlider = element.querySelector<HTMLInputElement>('.price-range-min');
    const maxSlider = element.querySelector<HTMLInputElement>('.price-range-max');
    expect(minSlider?.min).toBe('16');
    expect(minSlider?.max).toBe('89');
    expect(minSlider?.value).toBe('16');
    expect(maxSlider?.min).toBe('16');
    expect(maxSlider?.max).toBe('89');
    expect(maxSlider?.value).toBe('89');
    expect(component.selectedPriceLabel()).toBe('Precio: 16 € - 89 €');

    maxSlider!.value = '20';
    maxSlider!.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.selectedMaxPrice()).toBe(20);
    expect(component.selectedMinPrice()).toBeNull();
    expect(minSlider?.max).toBe('89');
    expect(maxSlider?.min).toBe('16');
    expect(component.filteredProducts().map((product) => product.name)).toEqual([
      'Jersey color block',
    ]);

    maxSlider!.value = '50';
    maxSlider!.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.selectedMinPrice()).toBeNull();
    expect(minSlider?.max).toBe('89');
    expect(maxSlider?.min).toBe('16');
    minSlider!.value = '38';
    minSlider!.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.selectedMinPrice()).toBe(38);
    expect(component.selectedMaxPrice()).toBe(50);
    expect(component.filteredProducts().map((product) => product.name)).toEqual([
      'Blazer de lino crudo',
      'Chaqueta negra fluida',
      'Gabardina negra',
      'Vestido midi negro',
    ]);

    minSlider!.value = '51';
    minSlider!.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.selectedMinPrice()).toBe(50);
    expect(minSlider?.value).toBe('50');
    expect(maxSlider?.value).toBe('50');

    maxSlider!.value = '49';
    maxSlider!.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.selectedMaxPrice()).toBe(50);
    expect(minSlider?.value).toBe('50');
    expect(maxSlider?.value).toBe('50');

    element.querySelector<HTMLButtonElement>('[role="combobox"][aria-label="Ubicación"]')?.click();
    fixture.detectChanges();
    const locationOptions = Array.from(
      element.querySelectorAll<HTMLElement>('#location-options [role="option"]'),
    ).map((option) => option.textContent?.trim());
    expect(locationOptions).toEqual(['Todas', 'Barcelona', 'Madrid', 'Valencia']);

    component.selectFilter('location', 'Barcelona');
    expect(component.filteredProducts()).toHaveLength(0);
    component.clearFilters();
    component.selectFilter('location', 'Barcelona');
    expect(component.filteredProducts().map((product) => product.name)).toEqual([
      'Traje gris grafito',
      'Chaqueta workwear',
    ]);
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

  it('loads persisted favorites and toggles them through the API', () => {
    authenticated.set(true);
    authRole.set('USUARIO');
    currentUserId.set(2);
    fixture.detectChanges();

    const favoritesRequest = httpMock.expectOne(`${API_BASE_URL}/articulos/favoritos`);
    expect(favoritesRequest.request.method).toBe('GET');
    favoritesRequest.flush(apiArticles.slice(0, 1));
    fixture.detectChanges();

    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
      '.favorite-toggle',
    );
    expect(buttons).toHaveLength(apiArticles.length);
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[0].textContent).toContain('♥');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false');

    buttons[1].click();
    const addRequest = httpMock.expectOne(`${API_BASE_URL}/articulos/2/favorito`);
    expect(addRequest.request.method).toBe('POST');
    expect(addRequest.request.body).toEqual({});
    addRequest.flush({ articuloId: 2, isFavorite: true });
    fixture.detectChanges();
    expect(component.isFavorite(2)).toBe(true);

    buttons[0].click();
    const removeRequest = httpMock.expectOne(`${API_BASE_URL}/articulos/1/favorito`);
    removeRequest.flush({ articuloId: 1, isFavorite: false });
    fixture.detectChanges();
    expect(component.isFavorite(1)).toBe(false);
  });

  it('does not show a favorite action on the seller’s own item', () => {
    authenticated.set(true);
    authRole.set('USUARIO');
    currentUserId.set(1);
    fixture.detectChanges();
    httpMock.expectOne(`${API_BASE_URL}/articulos/favoritos`).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.favorite-toggle')).toHaveLength(0);
    expect(component.canFavorite(component.products()[0])).toBe(false);
  });

  it('loads favorite state after the current user changes', () => {
    authenticated.set(true);
    authRole.set('USUARIO');
    currentUserId.set(1);
    fixture.detectChanges();
    httpMock.expectOne(`${API_BASE_URL}/articulos/favoritos`).flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.favorite-toggle')).toHaveLength(0);

    currentUserId.set(2);
    fixture.detectChanges();
    httpMock.expectOne(`${API_BASE_URL}/articulos/favoritos`).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.favorite-toggle')).toHaveLength(8);
    expect(component.canFavorite(component.products()[0])).toBe(true);
  });

  it('keeps favorite controls hidden from moderators and administrators', () => {
    authenticated.set(true);
    for (const role of ['MODERADOR', 'ADMINISTRADOR'] as const) {
      authRole.set(role);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.favorite-toggle')).toBeNull();
    }
  });
});

describe('Explore category route filter', () => {
  it('selects and filters locally by the category identified by categoria_id', async () => {
    await TestBed.configureTestingModule({
      imports: [Explore],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'articulos', component: Explore }]),
      ],
    }).compileComponents();

    const harness = await RouterTestingHarness.create();
    const httpMock = TestBed.inject(HttpTestingController);
    const component = await harness.navigateByUrl('/articulos?categoria_id=1', Explore);

    httpMock.expectOne(`${API_BASE_URL}/articulos`).flush(apiArticles);
    await harness.fixture.whenStable();
    expect(component.selectedCategory()).toBe('Trajes y americanas');
    httpMock.expectNone(`${API_BASE_URL}/articulos`);

    component.filtersOpen.set(true);
    harness.detectChanges();
    expect(
      harness.routeNativeElement
        ?.querySelector('.category-filter .filter-select-value')
        ?.textContent?.trim(),
    ).toBe('Trajes y americanas');
    expect(component.filteredProducts()).toHaveLength(2);
  });
});
