import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API_BASE_URL } from '../config';
import { AuthService } from '../services/auth.service';
import { AuthSessionService } from '../services/auth-session.service';
import { ArticuloFormModalService } from '../services/articulo-form-modal.service';
import { SocketService } from '../services/socket.service';
import { authInterceptor } from './auth.interceptor';

const token = (id: number, exp = 4102444800) =>
  `header.${btoa(JSON.stringify({ id, exp }))}.signature`;
const profile = { nombre: 'Ana', apellidos: '', username: 'ana', foto: null, rol: 'USUARIO' as const };

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;
  let session: AuthSessionService;
  const desconectar = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    desconectar.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: SocketService, useValue: { desconectar } },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    session = TestBed.inject(AuthSessionService);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    backend.verify();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('cierra la sesión activa y redirige cuando la API rechaza su token', () => {
    session.setAuthenticated(token(1), profile);
    const formulario = TestBed.inject(ArticuloFormModalService);
    formulario.abrir();
    let fallo: HttpErrorResponse | undefined;
    http.get(`${API_BASE_URL}/articulos/propios`).subscribe({ error: (error) => fallo = error });

    const request = backend.expectOne(`${API_BASE_URL}/articulos/propios`);
    expect(request.request.headers.get('Authorization')).toBe(token(1));
    request.flush({ message: 'Token de autenticación ha expirado' }, { status: 401, statusText: 'Unauthorized' });

    expect(fallo?.status).toBe(401);
    expect(auth.token()).toBeNull();
    expect(session.profile()).toBeNull();
    expect(formulario.abierto()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
    expect(desconectar).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(
      ['/login'], { queryParams: { sesion: 'expirada' } },
    );
  });

  it('interrumpe antes de enviar una petición con el token ya caducado', () => {
    const expiracion = Math.floor(Date.now() / 1000) + 60;
    session.setAuthenticated(token(1, expiracion), profile);
    vi.spyOn(Date, 'now').mockReturnValue(expiracion * 1000);
    let fallo: HttpErrorResponse | undefined;
    http.get(`${API_BASE_URL}/articulos/propios`).subscribe({ error: (error) => fallo = error });

    backend.expectNone(`${API_BASE_URL}/articulos/propios`);
    expect(fallo?.status).toBe(401);
    expect(auth.token()).toBeNull();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledOnce();
  });

  it('no cierra una nueva sesión por el 401 retrasado de otra anterior', () => {
    session.setAuthenticated(token(1), profile);
    http.get(`${API_BASE_URL}/articulos/propios`).subscribe({ error: () => {} });
    const request = backend.expectOne(`${API_BASE_URL}/articulos/propios`);
    session.setAuthenticated(token(2), profile);
    request.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(auth.token()).toBe(token(2));
    expect(session.profile()).toEqual(profile);
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
  });

  it('no confunde errores de login ni de otros servidores con una sesión caducada', () => {
    session.setAuthenticated(token(1), profile);
    http.post(`${API_BASE_URL}/auth/login`, {}).subscribe({ error: () => {} });
    const login = backend.expectOne(`${API_BASE_URL}/auth/login`);
    expect(login.request.headers.has('Authorization')).toBe(false);
    login.flush({}, { status: 401, statusText: 'Unauthorized' });

    http.get('https://otro.example/api').subscribe({ error: () => {} });
    const externa = backend.expectOne('https://otro.example/api');
    expect(externa.request.headers.has('Authorization')).toBe(false);
    externa.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(auth.token()).toBe(token(1));
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
  });

  it('respeta un token explícito distinto y no cierra la sesión si se rechaza', () => {
    session.setAuthenticated(token(1), profile);
    http.get(`${API_BASE_URL}/usuarios/perfil`, {
      headers: { Authorization: token(2) },
    }).subscribe({ error: () => {} });
    const request = backend.expectOne(`${API_BASE_URL}/usuarios/perfil`);
    expect(request.request.headers.get('Authorization')).toBe(token(2));
    request.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(auth.token()).toBe(token(1));
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
  });

  it('mantiene la sesión si el servidor responde 403 o 500', () => {
    session.setAuthenticated(token(1), profile);
    for (const status of [403, 500]) {
      http.get(`${API_BASE_URL}/articulos/propios`).subscribe({ error: () => {} });
      backend.expectOne(`${API_BASE_URL}/articulos/propios`)
        .flush({}, { status, statusText: 'Error' });
    }

    expect(auth.token()).toBe(token(1));
    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
  });
});
