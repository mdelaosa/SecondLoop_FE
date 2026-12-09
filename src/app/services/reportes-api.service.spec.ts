import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api-url';
import { ReportesApiService } from './reportes-api.service';

describe('ReportesApiService', () => {
  let service: ReportesApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReportesApiService);
    http = TestBed.inject(HttpTestingController);
    localStorage.setItem('token', 'report-token');
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem('token');
  });

  it('envía un reporte de usuario con el artículo explícitamente nulo', async () => {
    const request = service.createReport({
      articulo_id: null,
      usuario_reportado_id: 24,
      motivo: 'Acoso en los mensajes',
      detalle: null,
    });
    const post = http.expectOne(`${API_BASE_URL}/reportes`);

    expect(post.request.method).toBe('POST');
    expect(post.request.headers.get('authorization')).toBe('report-token');
    expect(post.request.body).toEqual({
      articulo_id: null,
      usuario_reportado_id: 24,
      motivo: 'Acoso en los mensajes',
      detalle: null,
    });

    post.flush({ message: 'Reporte publicado correctamente' });
    await expect(request).resolves.toBeUndefined();
  });

  it('no envía detalle superior al límite actual del BE', async () => {
    const request = service.createReport({
      articulo_id: 24,
      usuario_reportado_id: null,
      motivo: 'Otro motivo',
      detalle: 'x'.repeat(256),
    });

    await expect(request).rejects.toThrow('255 caracteres');
    http.expectNone(`${API_BASE_URL}/reportes`);
  });

  it('obtiene los reportes en revisión con el token de sesión', async () => {
    const request = service.getPendingReports();
    const get = http.expectOne(`${API_BASE_URL}/reportes?estado=EN_REVISION`);

    expect(get.request.method).toBe('GET');
    expect(get.request.headers.get('authorization')).toBe('report-token');

    const report = {
      id: 8,
      motivo: 'Artículo prohibido',
      detalle: null,
      estado: 'EN_REVISION',
      creado_en: '2026-12-03T22:00:00.000Z',
      usuario_reportado_id: null,
      emisor_id: 4,
      articulo_id: 24,
      tipo_reporte: 'Articulo',
      articulo: 'Bolso',
      usuario_reportado_username: null,
      url_foto: null,
    };
    get.flush({ reportes: [report, report] });

    await expect(request).resolves.toHaveLength(1);
    expect(service.pendingReportCount()).toBe(1);
  });

  it('obtiene todos los reportes sin filtrar estado para reconstruir el historial', async () => {
    const request = service.getAllReports();
    const get = http.expectOne(`${API_BASE_URL}/reportes`);

    expect(get.request.method).toBe('GET');
    expect(get.request.headers.get('authorization')).toBe('report-token');
    get.flush({ reportes: [] });

    await expect(request).resolves.toEqual([]);
  });

  it('interpreta la respuesta null del BE como cola vacía', async () => {
    const request = service.getPendingReports();
    http.expectOne(`${API_BASE_URL}/reportes?estado=EN_REVISION`).flush({ reportes: null });

    await expect(request).resolves.toEqual([]);
  });

  it('no consulta la cola si no hay sesión', async () => {
    localStorage.removeItem('token');
    const request = service.getPendingReports();

    await expect(request).rejects.toThrow('Inicia sesión');
    http.expectNone(`${API_BASE_URL}/reportes?estado=EN_REVISION`);
  });

  it('envía la acción de moderación al endpoint que resuelve el reporte', async () => {
    const request = service.moderateReport({
      accion: 'RETIRAR_ARTICULO',
      detalle: 'Artículo no permitido.',
      reporte_id: 8,
    });
    const post = http.expectOne(`${API_BASE_URL}/moderaciones`);

    expect(post.request.method).toBe('POST');
    expect(post.request.headers.get('authorization')).toBe('report-token');
    expect(post.request.body).toEqual({
      accion: 'RETIRAR_ARTICULO',
      detalle: 'Artículo no permitido.',
      reporte_id: 8,
    });

    post.flush({ message: 'Moderación registrada correctamente' });
    await expect(request).resolves.toBeUndefined();
  });

  it('increments the pending report count when a resolved report is reopened', async () => {
    const reportsRequest = service.getPendingReports();
    http.expectOne(`${API_BASE_URL}/reportes?estado=EN_REVISION`).flush({ reportes: [{ id: 8 }] });
    await reportsRequest;

    const moderationRequest = service.moderateReport({
      accion: 'REABRIR_REPORTE',
      detalle: null,
      reporte_id: 8,
    });
    http.expectOne(`${API_BASE_URL}/moderaciones`).flush({});
    await moderationRequest;

    expect(service.pendingReportCount()).toBe(2);
  });

  it('obtiene el historial de moderación de un reporte', async () => {
    const request = service.getModerationHistory(8);
    const get = http.expectOne(`${API_BASE_URL}/moderaciones/reporte/8`);

    expect(get.request.method).toBe('GET');
    expect(get.request.headers.get('authorization')).toBe('report-token');
    get.flush({
      historial: [
        {
          id: 4,
          accion: 'RETIRAR_ARTICULO',
          detalle: null,
          creado_en: '2026-12-03T22:00:00.000Z',
          reporte_id: 8,
          moderador_id: 1,
        },
      ],
    });

    await expect(request).resolves.toHaveLength(1);
  });
});
