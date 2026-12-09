import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthSessionService } from '../../../services/auth-session.service';
import { ReportesApiService } from '../../../services/reportes-api.service';
import { SocketService } from '../../../services/socket.service';
import { Administracion } from './administracion';

describe('Administracion', () => {
  let fixture: ComponentFixture<Administracion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Administracion],
      providers: [
        provideRouter([]),
        {
          provide: AuthSessionService,
          useValue: {
            profile: signal({
              nombre: 'Álex',
              apellidos: 'Moreno',
              username: 'alex',
              rol: 'ADMINISTRADOR',
            }).asReadonly(),
            logout: vi.fn(),
          },
        },
        {
          provide: ReportesApiService,
          useValue: {
            pendingReportCount: signal<number | null>(5),
            pendingCountError: signal(false),
            getPendingReports: vi.fn().mockResolvedValue([]),
          },
        },
        { provide: SocketService, useValue: { desconectar: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Administracion);
    fixture.detectChanges();
  });

  it('renders administration and moderation navigation without incidents', () => {
    const element = fixture.nativeElement as HTMLElement;
    const labels = Array.from(element.querySelectorAll('nav a')).map((link) =>
      link.textContent?.trim(),
    );

    expect(labels).toEqual(['Resumen', 'Usuarios', 'Categorías', 'Reportes5', 'Historial']);
    expect(element.querySelector('app-brand')).toBeTruthy();
    expect(element.textContent).toContain('Álex Moreno');
  });
});
