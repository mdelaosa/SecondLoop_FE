import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Articulo } from '../../../models/articulo';
import { Rol } from '../../../models/rol';
import { ArticuloService } from '../../../services/articulo.service';
import { AuthSessionService } from '../../../services/auth-session.service';
import { ReporteApi, ReportesApiService } from '../../../services/reportes-api.service';
import { ModeracionReportes } from './moderacion-reportes';

const userReport: ReporteApi = {
  id: 23,
  motivo: 'Posible estafa',
  detalle: null,
  estado: 'EN_REVISION',
  creado_en: '2026-12-03T22:00:00.000Z',
  usuario_reportado_id: 12,
  emisor_id: 1,
  articulo_id: null,
  tipo_reporte: 'Usuario',
  articulo: null,
  usuario_reportado_username: 'usuario-reportado',
  url_foto: null,
};

const createArticleReport = (id: number, articuloId: number, articulo: string): ReporteApi => ({
  ...userReport,
  id,
  usuario_reportado_id: null,
  articulo_id: articuloId,
  tipo_reporte: 'Articulo',
  articulo,
});

const selectedArticle: Articulo = {
  id: 32,
  titulo: 'Título devuelto por el detalle seleccionado',
  descripcion: '',
  precio: 25,
  talla: 'M',
  genero: 'UNISEX',
  marca: null,
  estado_conservacion: 'BUEN_ESTADO',
  estado: 'PUBLICADO',
  publicado_en: '2026-12-03T22:00:00.000Z',
  vendido_en: null,
  categoria_id: 1,
  categoria_nombre: 'Camisetas',
  vendedor_id: 5,
  vendedor_nombre: 'Pedro García',
  vendedor_username: 'pedrog',
  vendedor_foto: null,
  localizacion: 'Bilbao',
  fotos: [],
};

describe('ModeracionReportes', () => {
  const reportesApi = {
    getPendingReports: vi.fn(),
    getAllReports: vi.fn(),
    getModerationHistory: vi.fn(),
    moderateReport: vi.fn(),
  };
  const articuloService = { getById: vi.fn() };
  const role = signal<Rol | null>('MODERADOR');
  let fixture: ComponentFixture<ModeracionReportes>;

  beforeEach(async () => {
    role.set('MODERADOR');
    reportesApi.getPendingReports.mockClear();
    reportesApi.getAllReports.mockClear();
    reportesApi.getModerationHistory.mockClear();
    reportesApi.moderateReport.mockClear();
    articuloService.getById.mockReset();
    reportesApi.getPendingReports.mockResolvedValue([userReport]);
    reportesApi.getAllReports.mockResolvedValue([userReport]);
    reportesApi.getModerationHistory.mockResolvedValue([]);
    reportesApi.moderateReport.mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [ModeracionReportes],
      providers: [
        provideRouter([]),
        { provide: ReportesApiService, useValue: reportesApi },
        { provide: ArticuloService, useValue: articuloService },
        { provide: AuthSessionService, useValue: { role: role.asReadonly() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ModeracionReportes);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('activa las acciones para resolver reportes de usuario a moderadores', () => {
    const element = fixture.nativeElement as HTMLElement;
    const buttons = element.querySelectorAll<HTMLButtonElement>('.decision-actions button');

    expect(buttons).toHaveLength(2);
    expect([...buttons].every((button) => !button.disabled)).toBe(true);
    expect(element.querySelector('.article-full-link')).toBeNull();
    expect(element.querySelector('.filter-button')).toBeNull();
    expect(element.querySelector('.queue-header')?.textContent).toContain('1 pendientes');
  });

  it('muestra el nombre del responsable y su rol cuando no hay nombre', async () => {
    reportesApi.getModerationHistory.mockResolvedValue([
      {
        id: 1,
        accion: 'CIERRE_SIN_INFRACCION',
        creado_en: '2026-12-04T10:00:00.000Z',
        reporte_id: userReport.id,
        moderador_id: 2,
        responsable_nombre: 'Ana García',
        responsable_rol: 'MODERADOR',
      },
      {
        id: 2,
        accion: 'BLOQUEAR_USUARIO',
        creado_en: '2026-12-04T11:00:00.000Z',
        reporte_id: userReport.id,
        moderador_id: 7,
        responsable_nombre: null,
        responsable_rol: 'ADMINISTRADOR',
      },
    ]);

    fixture.destroy();
    fixture = TestBed.createComponent(ModeracionReportes);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      const labels = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll('.activity-moderator'),
        (element) => element.textContent?.trim(),
      );
      expect(labels).toEqual(['Administrador #7', 'Ana García']);
    });
  });

  it('muestra la resolución como toast y lo oculta tras tres segundos', async () => {
    const element = fixture.nativeElement as HTMLElement;
    const blockButton = element.querySelectorAll<HTMLButtonElement>('.decision-actions button')[1];
    blockButton.click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.resolution-toast')?.textContent).toContain(
        'La resolución se ha registrado correctamente.',
      );
    });

    expect(element.querySelector('.detail-body .action-message--success')).toBeNull();
    expect(reportesApi.moderateReport).toHaveBeenCalledWith({
      accion: 'BLOQUEAR_USUARIO',
      detalle: null,
      reporte_id: userReport.id,
    });

    await new Promise((resolve) => setTimeout(resolve, 3100));
    fixture.detectChanges();
    expect(element.querySelector('.resolution-toast')).toBeNull();
  });

  it('muestra en cada fila el nombre de su propio artículo', async () => {
    const firstReport = createArticleReport(31, 31, 'Camiseta Vans');
    const selectedReport = createArticleReport(32, 32, 'Chaqueta Denim');
    reportesApi.getPendingReports.mockResolvedValueOnce([firstReport, selectedReport]);
    reportesApi.getAllReports.mockResolvedValueOnce([firstReport, selectedReport]);
    articuloService.getById.mockReturnValue(of(selectedArticle));

    fixture.destroy();
    const listFixture = TestBed.createComponent(ModeracionReportes);
    listFixture.detectChanges();

    await vi.waitFor(() => {
      listFixture.detectChanges();
      expect(listFixture.nativeElement.textContent).toContain('Camiseta Vans');
      expect(listFixture.nativeElement.textContent).toContain('Chaqueta Denim');
    });

    const rows = listFixture.nativeElement.querySelectorAll('.report-row');
    expect(rows[0].textContent).toContain('Chaqueta Denim');
    expect(rows[1].textContent).toContain('Camiseta Vans');
    expect(articuloService.getById).toHaveBeenCalledWith(selectedReport.articulo_id);

    const articleLink = listFixture.nativeElement.querySelector(
      '.article-full-link',
    ) as HTMLAnchorElement;
    expect(articleLink.getAttribute('href')).toBe('/articulo/32');
    expect(articleLink.getAttribute('target')).toBe('_blank');
  });
});
