import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { AdministrationApiService } from '../../../services/administration-api.service';
import { AuthSessionService } from '../../../services/auth-session.service';
import { PerfilUsuarioSesion } from '../../../services/service-auth';
import { AdministracionResumen } from './administracion-resumen';

describe('AdministracionResumen', () => {
  let fixture: ComponentFixture<AdministracionResumen>;
  const api = {
    getStatistics: vi.fn(),
  };
  const profile = signal<PerfilUsuarioSesion | null>({
    nombre: 'Laura',
    apellidos: 'Sánchez',
    username: 'lauras',
    foto: null,
    rol: 'ADMINISTRADOR',
  });

  beforeEach(async () => {
    profile.set({
      nombre: 'Laura',
      apellidos: 'Sánchez',
      username: 'lauras',
      foto: null,
      rol: 'ADMINISTRADOR',
    });
    api.getStatistics.mockReturnValue(
      of({
        articulos_publicados: 124,
        articulos_vendidos: 42,
        usuarios_activos: 88,
        reportes_gestionados: 13,
        porcentaje_contenido_seguro: 96.5,
        valoracion_media: 4.8,
        grafica_ultimos_6_meses: [
          { mes: 'Jul 2026', publicados: 2, vendidos: 1 },
          { mes: 'Ago 2026', publicados: 2, vendidos: 1 },
          { mes: 'Sep 2026', publicados: 2, vendidos: 1 },
          { mes: 'Oct 2026', publicados: 2, vendidos: 1 },
          { mes: 'Nov 2026', publicados: 3, vendidos: 1 },
          { mes: 'Dic 2026', publicados: 2, vendidos: 1 },
        ],
      }),
    );

    await TestBed.configureTestingModule({
      imports: [AdministracionResumen],
      providers: [
        { provide: AdministrationApiService, useValue: api },
        { provide: AuthSessionService, useValue: { profile: profile.asReadonly() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdministracionResumen);
    fixture.detectChanges();
  });

  it('renders the statistics returned by the backend', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Hola, Laura');
    expect(element.querySelectorAll('.metric-card')).toHaveLength(4);
    expect(element.textContent).toContain('124');
    expect(element.textContent).toContain('88');
    expect(element.textContent).toContain('Salud de la comunidad');
    expect(element.textContent).toContain('Actividad de la plataforma');
    expect(element.textContent).toContain('Artículos publicados y vendidos');
    expect(element.textContent).toContain('Últimos 30 días');
    expect(element.querySelectorAll('.chart-bar')).toHaveLength(12);
    expect(element.textContent).not.toContain('18.429');
  });

  it('uses the monthly data returned by the API for the chart', () => {
    api.getStatistics.mockReturnValue(
      of({
        articulos_publicados: 0,
        articulos_vendidos: 0,
        usuarios_activos: 0,
        reportes_gestionados: 0,
        porcentaje_contenido_seguro: 100,
        valoracion_media: 0,
        grafica_ultimos_6_meses: [
          { mes: 'API month', publicados: 100, vendidos: 50 },
          { mes: 'Empty month', publicados: 0, vendidos: 0 },
        ],
      }),
    );
    fixture = TestBed.createComponent(AdministracionResumen);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const chartLabels = Array.from(
      element.querySelectorAll('.chart-label'),
      (label) => label.textContent?.trim(),
    );
    expect(chartLabels).toEqual(['API month', 'Empty month']);
    const bars = element.querySelectorAll<HTMLElement>('.chart-bar');
    expect(Array.from(bars, (bar) => bar.title)).toEqual([
      '100 publicados',
      '50 vendidos',
      '0 publicados',
      '0 vendidos',
    ]);
    expect(Array.from(bars, (bar) => bar.style.height)).toEqual(['92px', '46px', '0px', '0px']);
  });

  it('filters the chart by the selected period', () => {
    const element = fixture.nativeElement as HTMLElement;
    const periodSelect = element.querySelector<HTMLSelectElement>('.chart-period')!;

    periodSelect.value = '3';
    periodSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(Array.from(element.querySelectorAll('.chart-label'), (label) => label.textContent?.trim()))
      .toEqual(['Oct 2026', 'Nov 2026', 'Dic 2026']);

    periodSelect.value = '1';
    periodSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(Array.from(element.querySelectorAll('.chart-label'), (label) => label.textContent?.trim()))
      .toEqual(['Dic 2026']);
  });

  it('shows an error when the statistics request fails', () => {
    api.getStatistics.mockReturnValue(throwError(() => new Error('Request failed')));
    fixture = TestBed.createComponent(AdministracionResumen);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No se pudieron cargar las estadísticas.',
    );
  });

  it('uses the username when the profile has no first name', () => {
    profile.update((current) => (current ? { ...current, nombre: '' } : current));
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain(
      'Hola, lauras',
    );
  });
});
