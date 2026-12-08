import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api-url';
import { AdministrationApiService } from './administration-api.service';

describe('AdministrationApiService', () => {
  let service: AdministrationApiService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AdministrationApiService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('requests the administrator statistics', () => {
    service.getStatistics().subscribe();

    const request = httpTestingController.expectOne(`${API_BASE_URL}/estadisticas`);
    expect(request.request.method).toBe('GET');
    request.flush({
      articulos_publicados: 12,
      articulos_vendidos: 4,
      usuarios_activos: 8,
      reportes_gestionados: 3,
    });
  });

  it('requests categories and published articles from the existing APIs', () => {
    service.getCategories().subscribe();
    service.getPublishedArticles().subscribe();

    const categoriesRequest = httpTestingController.expectOne(`${API_BASE_URL}/categorias`);
    const articlesRequest = httpTestingController.expectOne(`${API_BASE_URL}/articulos`);

    expect(categoriesRequest.request.method).toBe('GET');
    expect(articlesRequest.request.method).toBe('GET');
    categoriesRequest.flush([{ id: 2, nombre: 'Ropa' }]);
    articlesRequest.flush([{ categoria_id: 2 }]);
  });

  it('creates a category through the existing administrator endpoint', () => {
    service.createCategory('Vintage').subscribe();

    const request = httpTestingController.expectOne(`${API_BASE_URL}/categorias`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ nombre: 'Vintage' });
    request.flush({ id: 10, nombre: 'Vintage' });
  });
});
