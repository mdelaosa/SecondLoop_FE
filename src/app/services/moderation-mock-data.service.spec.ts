import { TestBed } from '@angular/core/testing';
import { ModerationMockDataService } from './moderation-mock-data.service';

describe('ModerationMockDataService', () => {
  let service: ModerationMockDataService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ModerationMockDataService);
  });

  it('should include the pending reports and activity shown in the mock dashboard', () => {
    expect(service.reports().filter((report) => report.estado === 'PENDIENTE')).toHaveLength(3);
    expect(service.activities()).toHaveLength(2);
  });

  it('should resolve a report and add the decision to shared history', () => {
    service.resolveReport('REP-1842', 'RETIRADO', 'Lucía Martín');

    expect(service.reports().find((report) => report.id === 'REP-1842')?.estado).toBe('RESUELTO');
    expect(service.activities()[0]).toMatchObject({
      resultado: 'RETIRADO',
      accion: 'Artículo retirado',
      articulo: 'Mocasines granate',
      reporteId: 'REP-1842',
      moderador: 'Lucía Martín',
    });
  });

  it('should undo a recorded decision and return its report to the review queue', () => {
    service.resolveReport('REP-1842', 'RETIRADO', 'Lucía Martín');
    const activityId = service.activities()[0].id;

    service.undoResolution(activityId);

    expect(service.reports().find((report) => report.id === 'REP-1842')?.estado).toBe('PENDIENTE');
    expect(service.activities().some((activity) => activity.id === activityId)).toBe(false);
    expect(service.activities()).toHaveLength(2);
  });
});
