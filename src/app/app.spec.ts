import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import { vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { API_BASE_URL } from './config';
import { Rol } from './models/rol';
import { AuthSessionService } from './services/auth-session.service';
import { NotificacionesService } from './services/notificaciones.service';
import { SocketService } from './services/socket.service';

describe('App', () => {
  const role = signal<Rol | null>(null);

  beforeEach(async () => {
    localStorage.removeItem('token');
    role.set('USUARIO');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthSessionService,
          useValue: {
            role: role.asReadonly(),
            resolveRole: vi.fn().mockResolvedValue('USUARIO'),
          },
        },
        {
          provide: SocketService,
          useValue: {
            desconectar: vi.fn(),
            escucharMensajes: () => EMPTY,
            escucharNotificacionesLeidas: () => EMPTY,
          },
        },
        {
          provide: NotificacionesService,
          useValue: { obtenerNotificaciones: vi.fn().mockResolvedValue([]) },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the home component', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-home')).toBeTruthy();
    expect(compiled.querySelector('app-navbar')).toBeTruthy();
    expect(compiled.querySelector('app-footer')).toBeTruthy();
  });

  it('should render the explore component inside the global shell', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/articulos');
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${API_BASE_URL}/articulos`).flush([]);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-explore')).toBeTruthy();
    expect(compiled.querySelector('app-navbar')).toBeTruthy();
    expect(compiled.querySelector('app-footer')).toBeTruthy();
  });

  it('passes the authenticated role to the public navigation header', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const navbar = (fixture.nativeElement as HTMLElement).querySelector('app-navbar');
    expect(navbar?.textContent).toContain('Mensajes');
    expect(navbar?.textContent).toContain('Perfil');
    expect(navbar?.textContent).not.toContain('Iniciar sesión');
  });
});


