import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AdministrationApiService } from '../../../services/administration-api.service';
import { AdministracionResumen } from './administracion-resumen';

describe('AdministracionResumen', () => {
  let fixture: ComponentFixture<AdministracionResumen>;
  const api = {
    getStatistics: vi.fn(),
  };

  beforeEach(async () => {
    api.getStatistics.mockReturnValue(
      of({
        articulos_publicados: 124,
        articulos_vendidos: 42,
        usuarios_activos: 88,
        reportes_gestionados: 13,
      }),
    );

    await TestBed.configureTestingModule({
      imports: [AdministracionResumen],
      providers: [{ provide: AdministrationApiService, useValue: api }],
    }).compileComponents();

    fixture = TestBed.createComponent(AdministracionResumen);
    fixture.detectChanges();
  });

  it('renders the statistics returned by the backend', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelectorAll('.metric-card')).toHaveLength(4);
    expect(element.textContent).toContain('124');
    expect(element.textContent).toContain('88');
    expect(element.textContent).toContain('Totales generales');
    expect(element.textContent).not.toContain('18.429');
  });

  it('shows an error when the statistics request fails', () => {
    api.getStatistics.mockReturnValue(throwError(() => new Error('Request failed')));
    fixture = TestBed.createComponent(AdministracionResumen);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No se pudieron cargar las estadísticas.',
    );
  });
});
