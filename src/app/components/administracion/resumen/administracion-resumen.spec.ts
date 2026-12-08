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

  it('uses the username when the profile has no first name', () => {
    profile.update((current) => (current ? { ...current, nombre: '' } : current));
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain(
      'Hola, lauras',
    );
  });
});
