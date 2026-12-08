import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PerfilUsuarioSesion, ServiceAuth } from './service-auth';
import { AuthSessionService } from './auth-session.service';
import { AuthService } from './auth.service';

const profile: PerfilUsuarioSesion = {
  nombre: 'Laura',
  apellidos: 'Sanchez',
  username: 'lauras',
  foto: null,
  rol: 'ADMINISTRADOR',
};

describe('AuthSessionService', () => {
  const messagingAuth = {
    token: () => localStorage.getItem('token') ?? localStorage.getItem('secondloop_token'),
    setAuthenticated: vi.fn((token: string) => {
      localStorage.setItem('token', token);
      localStorage.removeItem('secondloop_token');
    }),
    logout: vi.fn(() => localStorage.removeItem('token')),
  };

  beforeEach(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('secondloop_token');
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('secondloop_token');
  });

  it('restores a role from the authenticated profile when a token exists', async () => {
    const obtenerPerfilUsuario = vi.fn().mockResolvedValue(profile);
    TestBed.configureTestingModule({
      providers: [
        { provide: ServiceAuth, useValue: { obtenerPerfilUsuario } },
        { provide: AuthService, useValue: messagingAuth },
      ],
    });
    const session = TestBed.inject(AuthSessionService);
    localStorage.setItem('token', 'valid-token');

    await expect(session.resolveRole()).resolves.toBe('ADMINISTRADOR');
    expect(obtenerPerfilUsuario).toHaveBeenCalledWith('valid-token');
    expect(session.role()).toBe('ADMINISTRADOR');
    expect(session.profile()).toEqual(profile);
    expect(messagingAuth.setAuthenticated).toHaveBeenCalledWith('valid-token', 'ADMINISTRADOR');
  });

  it('migrates an existing messaging token into the shared session', async () => {
    const obtenerPerfilUsuario = vi.fn().mockResolvedValue(profile);
    TestBed.configureTestingModule({
      providers: [
        { provide: ServiceAuth, useValue: { obtenerPerfilUsuario } },
        { provide: AuthService, useValue: messagingAuth },
      ],
    });
    const session = TestBed.inject(AuthSessionService);
    localStorage.setItem('secondloop_token', 'legacy-token');

    await expect(session.resolveRole()).resolves.toBe('ADMINISTRADOR');

    expect(obtenerPerfilUsuario).toHaveBeenCalledWith('legacy-token');
    expect(localStorage.getItem('token')).toBe('legacy-token');
    expect(localStorage.getItem('secondloop_token')).toBeNull();
  });

  it('clears sessions whose profile has no recognized role', async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ServiceAuth, useValue: { obtenerPerfilUsuario: vi.fn().mockResolvedValue(null) } },
        { provide: AuthService, useValue: messagingAuth },
      ],
    });
    const session = TestBed.inject(AuthSessionService);
    localStorage.setItem('token', 'token-without-role');

    await expect(session.resolveRole()).resolves.toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('clears the token and role when logging out', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: messagingAuth }],
    });
    const session = TestBed.inject(AuthSessionService);
    session.setAuthenticated('valid-token', { ...profile, rol: 'MODERADOR' });

    session.logout();

    expect(localStorage.getItem('token')).toBeNull();
    expect(session.role()).toBeNull();
    expect(session.profile()).toBeNull();
  });
});
