import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AuthSessionService } from '../services/auth-session.service';
import { SocketService } from '../services/socket.service';
import { authGuard } from './auth.guard';

const token = (exp: number) => `header.${btoa(JSON.stringify({ id: 1, exp }))}.signature`;

describe('authGuard', () => {
  const desconectar = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    desconectar.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: SocketService, useValue: { desconectar } },
      ],
    });
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  const comprobar = () => TestBed.runInInjectionContext(() =>
    authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  );
  const url = (result: ReturnType<typeof comprobar>) =>
    result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : null;

  it('permite acceder con un token vigente', () => {
    TestBed.inject(AuthService).setAuthenticated(token(4102444800), 'USUARIO');
    expect(comprobar()).toBe(true);
  });

  it('cierra la sesión caducada y redirige al inicio de sesión', () => {
    const session = TestBed.inject(AuthSessionService);
    const expiracion = Math.floor(Date.now() / 1000) + 60;
    session.setAuthenticated(token(expiracion), {
      nombre: 'Ana', apellidos: '', username: 'ana', foto: null, rol: 'USUARIO',
    });
    expect(comprobar()).toBe(true);
    vi.spyOn(Date, 'now').mockReturnValue(expiracion * 1000);

    expect(url(comprobar())).toBe('/login?sesion=expirada');
    expect(localStorage.getItem('token')).toBeNull();
    expect(session.profile()).toBeNull();
    expect(desconectar).toHaveBeenCalledOnce();
  });

  it('mantiene la redirección al inicio para visitantes sin sesión', () => {
    expect(url(comprobar())).toBe('/');
  });
});
