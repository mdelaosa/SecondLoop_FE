import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  ModeracionApi,
  ReporteApi,
  ReportesApiService,
} from '../../../services/reportes-api.service';
import { ModeracionHistorial } from './moderacion-historial';

const reviewedReport: ReporteApi = {
  id: 8,
  motivo: 'Contenido inapropiado',
  detalle: null,
  estado: 'REVISADO',
  creado_en: '2026-12-03T22:00:00.000Z',
  usuario_reportado_id: null,
  emisor_id: 1,
  articulo_id: 91,
  tipo_reporte: 'Articulo',
  articulo: 'Chaqueta',
  usuario_reportado_username: null,
  url_foto: null,
};

const resolution: ModeracionApi = {
  id: 14,
  accion: 'RETIRAR_ARTICULO',
  detalle: null,
  creado_en: '2026-12-04T10:00:00.000Z',
  reporte_id: reviewedReport.id,
  moderador_id: 2,
  responsable_nombre: 'Ana García',
  responsable_rol: 'MODERADOR',
};

const earlierResolution: ModeracionApi = {
  ...resolution,
  id: 13,
  accion: 'CIERRE_SIN_INFRACCION',
  creado_en: '2026-12-04T09:00:00.000Z',
  moderador_id: 7,
  responsable_nombre: null,
  responsable_rol: 'ADMINISTRADOR',
};

const reopening: ModeracionApi = {
  ...resolution,
  id: 15,
  accion: 'REABRIR_REPORTE',
  creado_en: '2026-12-04T11:00:00.000Z',
};

describe('ModeracionHistorial', () => {
  const reportesApi = {
    getAllReports: vi.fn(),
    getModerationHistory: vi.fn(),
    moderateReport: vi.fn(),
  };
  let fixture: ComponentFixture<ModeracionHistorial>;

  beforeEach(async () => {
    reportesApi.getAllReports.mockReset();
    reportesApi.getModerationHistory.mockReset();
    reportesApi.moderateReport.mockReset();
    reportesApi.getAllReports
      .mockResolvedValueOnce([reviewedReport])
      .mockResolvedValueOnce([{ ...reviewedReport, estado: 'EN_REVISION' }]);
    reportesApi.getModerationHistory
      .mockResolvedValueOnce([earlierResolution, resolution])
      .mockResolvedValueOnce([earlierResolution, resolution, reopening]);
    reportesApi.moderateReport.mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [ModeracionHistorial],
      providers: [{ provide: ReportesApiService, useValue: reportesApi }],
    }).compileComponents();

    fixture = TestBed.createComponent(ModeracionHistorial);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Chaqueta');
    });
  });

  it('reabre un reporte desde una actividad pasada y conserva el historial', async () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(reportesApi.getAllReports).toHaveBeenCalled();
    expect(element.textContent).toContain('Chaqueta');
    const optionsButton = element.querySelector<HTMLButtonElement>('.history-more-button');
    const pastActionButton = element.querySelectorAll<HTMLButtonElement>('.history-more-button')[1];
    expect(optionsButton?.disabled).toBe(false);
    expect(pastActionButton?.disabled).toBe(false);
    pastActionButton?.click();
    fixture.detectChanges();

    expect(element.textContent).toContain('Ana García');
    expect(element.textContent).toContain('Administrador #7');
    const undoButton = element.querySelector<HTMLButtonElement>('[role="menuitem"]');
    expect(undoButton).toBeDefined();
    undoButton?.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.textContent).toContain('Reporte reabierto');
    });

    expect(element.textContent).toContain('No disponible: el reporte ya está en revisión.');
    expect(element.textContent?.replace(/\s+/g, ' ')).toContain(
      'Esta acción no revierte la decisión de moderación anterior',
    );
    expect(reportesApi.moderateReport).toHaveBeenCalledWith({
      accion: 'REABRIR_REPORTE',
      detalle: null,
      reporte_id: reviewedReport.id,
    });
    expect(element.querySelectorAll('tbody tr')).toHaveLength(3);
    const optionButtons = element.querySelectorAll<HTMLButtonElement>('.history-more-button');
    expect([...optionButtons].every((button) => button.disabled)).toBe(true);
  });

  it('identifica al responsable cuando el servidor todavía no envía nombre ni rol', async () => {
    reportesApi.getAllReports.mockReset().mockResolvedValue([reviewedReport]);
    reportesApi.getModerationHistory.mockReset().mockResolvedValue([
      { ...resolution, responsable_nombre: undefined, responsable_rol: undefined },
    ]);
    fixture.destroy();
    fixture = TestBed.createComponent(ModeracionHistorial);
    fixture.detectChanges();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Responsable #2');
    });
  });
});
